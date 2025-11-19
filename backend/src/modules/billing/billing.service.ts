import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Invoice, InvoiceStatus } from './entities/invoice.entity';
import { PaymentMethod } from './entities/payment-method.entity';
import { Subscription } from '../subscription/entities/subscription.entity';
import { CreatePaymentMethodDto } from './dto/create-payment-method.dto';
import { StripeIntegrationService } from './stripe-integration.service';
import Stripe from 'stripe';

/**
 * Billing Service
 * Manages Stripe integration, invoices, and payment methods
 */
@Injectable()
export class BillingService {
  private readonly logger = new Logger(BillingService.name);
  private readonly stripeSecretKey: string;
  private readonly stripeWebhookSecret: string;

  constructor(
    @InjectRepository(Invoice)
    private invoiceRepository: Repository<Invoice>,
    @InjectRepository(PaymentMethod)
    private paymentMethodRepository: Repository<PaymentMethod>,
    @InjectRepository(Subscription)
    private subscriptionRepository: Repository<Subscription>,
    private configService: ConfigService,
    private eventEmitter: EventEmitter2,
    private stripeIntegrationService: StripeIntegrationService,
  ) {
    this.stripeSecretKey = this.configService.get<string>('STRIPE_SECRET_KEY', '');
    this.stripeWebhookSecret = this.configService.get<string>('STRIPE_WEBHOOK_SECRET', '');
  }

  /**
   * Create Stripe customer for tenant
   */
  async createCustomer(tenantId: string, email: string, name: string): Promise<void> {
    try {
      this.logger.log(`Creating Stripe customer for tenant ${tenantId}`);

      const customer = await this.stripeIntegrationService.createCustomer({
        email,
        name,
        tenantId,
        metadata: {
          platform: 'seo-intelligence',
        },
      });

      await this.subscriptionRepository.update(
        { tenantId },
        { stripeCustomerId: customer.id }
      );

      this.logger.log(`Created Stripe customer ${customer.id} for tenant ${tenantId}`);
    } catch (error) {
      this.logger.error('Failed to create Stripe customer', error);
      throw new Error(`Customer creation failed: ${error.message}`);
    }
  }

  /**
   * Add payment method
   */
  async addPaymentMethod(
    tenantId: string,
    createDto: CreatePaymentMethodDto,
  ): Promise<PaymentMethod> {
    try {
      this.logger.log(`Adding payment method for tenant ${tenantId}`);

      // Get subscription to find customer ID
      const subscription = await this.subscriptionRepository.findOne({
        where: { tenantId }
      });

      if (!subscription?.stripeCustomerId) {
        throw new BadRequestException('Stripe customer not found for tenant');
      }

      // Attach payment method to customer in Stripe
      const stripePaymentMethod = await this.stripeIntegrationService.attachPaymentMethod(
        createDto.stripePaymentMethodId,
        subscription.stripeCustomerId
      );

      // If setting as default, unset other default methods
      if (createDto.isDefault) {
        await this.paymentMethodRepository.update(
          { tenantId, isDefault: true },
          { isDefault: false },
        );

        // Set as default in Stripe
        await this.stripeIntegrationService.setDefaultPaymentMethod(
          subscription.stripeCustomerId,
          stripePaymentMethod.id
        );
      }

      // Create payment method record with real Stripe data
      const paymentMethod = this.paymentMethodRepository.create({
        tenantId,
        stripePaymentMethodId: stripePaymentMethod.id,
        type: stripePaymentMethod.type as any,
        isDefault: createDto.isDefault || false,
        cardBrand: stripePaymentMethod.card?.brand || null,
        cardLast4: stripePaymentMethod.card?.last4 || null,
        cardExpMonth: stripePaymentMethod.card?.exp_month || null,
        cardExpYear: stripePaymentMethod.card?.exp_year || null,
      });

      const saved = await this.paymentMethodRepository.save(paymentMethod);

      this.eventEmitter.emit('payment_method.added', { paymentMethod: saved, tenantId });

      return saved;
    } catch (error) {
      this.logger.error('Failed to add payment method', error);
      throw new Error(`Payment method addition failed: ${error.message}`);
    }
  }

  /**
   * Get payment methods for tenant
   */
  async getPaymentMethods(tenantId: string): Promise<PaymentMethod[]> {
    return this.paymentMethodRepository.find({
      where: { tenantId, deletedAt: null },
      order: { isDefault: 'DESC', createdAt: 'DESC' },
    });
  }

  /**
   * Set default payment method
   */
  async setDefaultPaymentMethod(tenantId: string, paymentMethodId: string): Promise<PaymentMethod> {
    const paymentMethod = await this.paymentMethodRepository.findOne({
      where: { id: paymentMethodId, tenantId },
    });

    if (!paymentMethod) {
      throw new NotFoundException('Payment method not found');
    }

    // Unset other default methods
    await this.paymentMethodRepository.update({ tenantId, isDefault: true }, { isDefault: false });

    paymentMethod.isDefault = true;
    return this.paymentMethodRepository.save(paymentMethod);
  }

  /**
   * Delete payment method
   */
  async deletePaymentMethod(tenantId: string, paymentMethodId: string): Promise<void> {
    try {
      const paymentMethod = await this.paymentMethodRepository.findOne({
        where: { id: paymentMethodId, tenantId },
      });

      if (!paymentMethod) {
        throw new NotFoundException('Payment method not found');
      }

      // Detach from Stripe
      await this.stripeIntegrationService.detachPaymentMethod(
        paymentMethod.stripePaymentMethodId
      );

      paymentMethod.deletedAt = new Date();
      await this.paymentMethodRepository.save(paymentMethod);

      this.eventEmitter.emit('payment_method.deleted', { paymentMethodId, tenantId });
    } catch (error) {
      this.logger.error('Failed to delete payment method', error);
      throw error;
    }
  }

  /**
   * Create invoice
   */
  async createInvoice(
    tenantId: string,
    subscriptionId: string,
    amount: number,
    description?: string,
  ): Promise<Invoice> {
    this.logger.log(`Creating invoice for tenant ${tenantId}`);

    const invoiceNumber = this.generateInvoiceNumber();

    const invoice = this.invoiceRepository.create({
      tenantId,
      subscriptionId,
      invoiceNumber,
      status: InvoiceStatus.OPEN,
      amountDue: amount,
      amountPaid: 0,
      amountRemaining: amount,
      subtotal: amount,
      currency: 'USD',
      description,
      dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
    });

    const saved = await this.invoiceRepository.save(invoice);

    this.eventEmitter.emit('invoice.created', { invoice: saved, tenantId });

    return saved;
  }

  /**
   * Get invoices for tenant
   */
  async getInvoices(tenantId: string): Promise<Invoice[]> {
    return this.invoiceRepository.find({
      where: { tenantId },
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Get invoice by ID
   */
  async getInvoice(tenantId: string, invoiceId: string): Promise<Invoice> {
    const invoice = await this.invoiceRepository.findOne({
      where: { id: invoiceId, tenantId },
    });

    if (!invoice) {
      throw new NotFoundException('Invoice not found');
    }

    return invoice;
  }

  /**
   * Mark invoice as paid
   */
  async markInvoicePaid(invoiceId: string, paymentIntentId?: string): Promise<Invoice> {
    const invoice = await this.invoiceRepository.findOne({ where: { id: invoiceId } });

    if (!invoice) {
      throw new NotFoundException('Invoice not found');
    }

    invoice.status = InvoiceStatus.PAID;
    invoice.amountPaid = invoice.amountDue;
    invoice.amountRemaining = 0;
    invoice.paidAt = new Date();

    if (paymentIntentId) {
      invoice.metadata = { ...invoice.metadata, paymentIntentId };
    }

    const updated = await this.invoiceRepository.save(invoice);

    this.eventEmitter.emit('invoice.paid', { invoice: updated, tenantId: invoice.tenantId });

    return updated;
  }

  /**
   * Handle Stripe webhook events with signature verification
   * CRITICAL SECURITY: Always verifies webhook signature before processing
   */
  async handleWebhook(signature: string, rawBody: Buffer | string): Promise<void> {
    this.logger.log('Processing Stripe webhook');

    if (!this.stripeWebhookSecret) {
      this.logger.error('STRIPE_WEBHOOK_SECRET not configured');
      throw new BadRequestException('Webhook secret not configured');
    }

    if (!signature) {
      this.logger.error('Missing Stripe signature header');
      throw new BadRequestException('Missing webhook signature');
    }

    let event: Stripe.Event;

    try {
      // CRITICAL: Verify webhook signature to prevent spoofing
      event = this.stripeIntegrationService.constructWebhookEvent(
        rawBody,
        signature,
        this.stripeWebhookSecret,
      );

      this.logger.log(`Verified webhook event: ${event.type}`);
    } catch (error) {
      this.logger.error(`Webhook signature verification failed: ${error.message}`);
      throw new BadRequestException('Invalid webhook signature');
    }

    // Process the verified event
    await this.processWebhookEvent(event);
  }

  /**
   * Process verified webhook event
   */
  private async processWebhookEvent(event: Stripe.Event): Promise<void> {
    switch (event.type) {
      case 'invoice.paid':
        await this.handleInvoicePaid(event.data.object as any);
        break;

      case 'invoice.payment_failed':
        await this.handleInvoicePaymentFailed(event.data.object as any);
        break;

      case 'customer.subscription.updated':
        await this.handleSubscriptionUpdated(event.data.object as any);
        break;

      case 'customer.subscription.deleted':
        await this.handleSubscriptionDeleted(event.data.object as any);
        break;

      case 'payment_method.attached':
        await this.handlePaymentMethodAttached(event.data.object as any);
        break;

      default:
        this.logger.log(`Unhandled webhook event type: ${event.type}`);
    }
  }

  /**
   * Handle invoice paid webhook
   */
  private async handleInvoicePaid(stripeInvoice: any): Promise<void> {
    this.logger.log(`Invoice paid: ${stripeInvoice.id}`);

    const invoice = await this.invoiceRepository.findOne({
      where: { stripeInvoiceId: stripeInvoice.id },
    });

    if (invoice) {
      await this.markInvoicePaid(invoice.id, stripeInvoice.payment_intent);
    }
  }

  /**
   * Handle invoice payment failed webhook
   */
  private async handleInvoicePaymentFailed(stripeInvoice: any): Promise<void> {
    this.logger.log(`Invoice payment failed: ${stripeInvoice.id}`);

    const invoice = await this.invoiceRepository.findOne({
      where: { stripeInvoiceId: stripeInvoice.id },
    });

    if (invoice) {
      this.eventEmitter.emit('invoice.payment_failed', {
        invoice,
        tenantId: invoice.tenantId,
      });
    }
  }

  /**
   * Handle subscription updated webhook
   */
  private async handleSubscriptionUpdated(stripeSubscription: any): Promise<void> {
    this.logger.log(`Subscription updated: ${stripeSubscription.id}`);

    this.eventEmitter.emit('subscription.webhook.updated', {
      stripeSubscriptionId: stripeSubscription.id,
      status: stripeSubscription.status,
    });
  }

  /**
   * Handle subscription deleted webhook
   */
  private async handleSubscriptionDeleted(stripeSubscription: any): Promise<void> {
    this.logger.log(`Subscription deleted: ${stripeSubscription.id}`);

    this.eventEmitter.emit('subscription.webhook.deleted', {
      stripeSubscriptionId: stripeSubscription.id,
    });
  }

  /**
   * Handle payment method attached webhook
   */
  private async handlePaymentMethodAttached(stripePaymentMethod: any): Promise<void> {
    this.logger.log(`Payment method attached: ${stripePaymentMethod.id}`);
  }

  /**
   * Retry failed payment for an invoice
   */
  async retryFailedPayment(invoiceId: string): Promise<void> {
    try {
      const invoice = await this.stripeIntegrationService.getInvoice(invoiceId);

      if (invoice.status !== 'open') {
        throw new Error(`Invoice ${invoiceId} is not in open state`);
      }

      let lastError: Error;
      const maxRetries = 3;

      for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
          await this.stripeIntegrationService.payInvoice(invoiceId);
          this.logger.log(`Successfully paid invoice ${invoiceId} on attempt ${attempt}`);
          return;
        } catch (error) {
          lastError = error;
          this.logger.warn(`Payment attempt ${attempt}/${maxRetries} failed`, error);

          if (attempt < maxRetries) {
            await new Promise(resolve => setTimeout(resolve, 2000 * attempt));
          }
        }
      }

      throw new Error(`Payment failed after ${maxRetries} retries: ${lastError.message}`);
    } catch (error) {
      this.logger.error('Failed to retry payment', error);
      throw error;
    }
  }

  /**
   * Calculate proration for plan changes
   */
  async calculateProration(
    tenantId: string,
    newPlanPrice: number,
    currentPeriodEnd: Date,
  ): Promise<number> {
    const now = new Date();
    const daysRemaining = Math.ceil((currentPeriodEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    const daysInPeriod = 30; // Assuming monthly billing

    // Calculate prorated amount
    const proratedCredit = (daysRemaining / daysInPeriod) * newPlanPrice;

    return Math.max(0, proratedCredit);
  }

  /**
   * Generate unique invoice number
   */
  private generateInvoiceNumber(): string {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const random = Math.floor(Math.random() * 10000)
      .toString()
      .padStart(4, '0');

    return `INV-${year}${month}-${random}`;
  }
}
