import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, MoreThan, LessThan, Like, In } from 'typeorm';
import { Invoice, InvoiceStatus, InvoiceLineItem } from '../entities/invoice.entity';
import { Transaction, TransactionType, TransactionStatus } from '../entities/transaction.entity';
import { PaymentMethod } from '../entities/payment-method.entity';
import {
  GetInvoicesRequestDto,
  GetInvoicesResponseDto,
  InvoiceResponseDto,
  PayInvoiceDto,
  GenerateInvoiceDto,
  InvoiceDownloadUrlResponseDto,
} from '../dto';
import Stripe from 'stripe';
import * as PDFDocument from 'pdfkit';
import { Readable } from 'stream';

/**
 * Invoice Service
 * Handles invoice generation, retrieval, payment, and PDF generation
 */
@Injectable()
export class InvoiceService {
  private readonly logger = new Logger(InvoiceService.name);
  private stripe: Stripe;

  constructor(
    @InjectRepository(Invoice)
    private invoiceRepository: Repository<Invoice>,
    @InjectRepository(Transaction)
    private transactionRepository: Repository<Transaction>,
    @InjectRepository(PaymentMethod)
    private paymentMethodRepository: Repository<PaymentMethod>,
  ) {
    // Initialize Stripe
    this.stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
      apiVersion: '2024-11-20.acacia',
    });
  }

  /**
   * Get invoices with filters and pagination
   */
  async getInvoices(
    request: GetInvoicesRequestDto,
    userId: string,
    tenantId: string,
  ): Promise<GetInvoicesResponseDto> {
    this.logger.log(`Getting invoices for user ${userId} in tenant ${tenantId}`);

    const { filters = {}, page = 1, limit = 20, sortBy = 'date', sortOrder = 'desc' } = request;

    // Build query
    const queryBuilder = this.invoiceRepository
      .createQueryBuilder('invoice')
      .where('invoice.userId = :userId', { userId })
      .andWhere('invoice.tenantId = :tenantId', { tenantId })
      .andWhere('invoice.deletedAt IS NULL');

    // Apply filters
    if (filters.status) {
      queryBuilder.andWhere('invoice.status = :status', { status: filters.status });
    }

    if (filters.startDate) {
      queryBuilder.andWhere('invoice.createdAt >= :startDate', {
        startDate: filters.startDate,
      });
    }

    if (filters.endDate) {
      queryBuilder.andWhere('invoice.createdAt <= :endDate', {
        endDate: filters.endDate,
      });
    }

    if (filters.minAmount !== undefined) {
      queryBuilder.andWhere('invoice.total >= :minAmount', {
        minAmount: filters.minAmount,
      });
    }

    if (filters.maxAmount !== undefined) {
      queryBuilder.andWhere('invoice.total <= :maxAmount', {
        maxAmount: filters.maxAmount,
      });
    }

    if (filters.search) {
      queryBuilder.andWhere(
        '(invoice.invoiceNumber ILIKE :search OR invoice.description ILIKE :search)',
        { search: `%${filters.search}%` },
      );
    }

    // Apply sorting
    const sortColumn =
      sortBy === 'date'
        ? 'invoice.createdAt'
        : sortBy === 'amount'
          ? 'invoice.total'
          : 'invoice.status';
    queryBuilder.orderBy(sortColumn, sortOrder.toUpperCase() as 'ASC' | 'DESC');

    // Get total count
    const total = await queryBuilder.getCount();

    // Apply pagination
    const skip = (page - 1) * limit;
    queryBuilder.skip(skip).take(limit);

    // Execute query
    const invoices = await queryBuilder
      .leftJoinAndSelect('invoice.paymentMethod', 'paymentMethod')
      .getMany();

    // Map to response DTOs
    const invoiceDtos: InvoiceResponseDto[] = invoices.map((invoice) =>
      this.mapInvoiceToDto(invoice),
    );

    return {
      invoices: invoiceDtos,
      total,
      page,
      limit,
      hasMore: skip + invoices.length < total,
    };
  }

  /**
   * Get a single invoice by ID
   */
  async getInvoice(invoiceId: string, userId: string, tenantId: string): Promise<InvoiceResponseDto> {
    this.logger.log(`Getting invoice ${invoiceId} for user ${userId}`);

    const invoice = await this.invoiceRepository.findOne({
      where: {
        id: invoiceId,
        userId,
        tenantId,
        deletedAt: null,
      },
      relations: ['paymentMethod'],
    });

    if (!invoice) {
      throw new NotFoundException('Invoice not found');
    }

    return this.mapInvoiceToDto(invoice);
  }

  /**
   * Generate a new invoice
   */
  async generateInvoice(
    request: GenerateInvoiceDto,
    userId: string,
    tenantId: string,
  ): Promise<InvoiceResponseDto> {
    this.logger.log(`Generating invoice for user ${userId}`);

    try {
      // Generate unique invoice number
      const invoiceNumber = await this.generateInvoiceNumber();

      // Calculate totals
      const lineItems = request.additionalLineItems || [];
      const subtotal = lineItems.reduce((sum, item) => sum + item.amount, 0);
      const tax = subtotal * 0.1; // 10% tax (configurable)
      const total = subtotal + tax;

      // Create invoice
      const invoice = this.invoiceRepository.create({
        invoiceNumber,
        status: InvoiceStatus.OPEN,
        userId,
        tenantId,
        subscriptionId: request.subscriptionId,
        subtotal,
        tax,
        total,
        amountDue: total,
        amountPaid: 0,
        currency: 'USD',
        lineItems,
        periodStart: request.periodStart,
        periodEnd: request.periodEnd,
        dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
      });

      const savedInvoice = await this.invoiceRepository.save(invoice);

      // Create Stripe invoice
      await this.createStripeInvoice(savedInvoice);

      return this.mapInvoiceToDto(savedInvoice);
    } catch (error) {
      this.logger.error(`Failed to generate invoice: ${error.message}`, error.stack);
      throw new InternalServerErrorException('Failed to generate invoice');
    }
  }

  /**
   * Pay an invoice
   */
  async payInvoice(
    invoiceId: string,
    request: PayInvoiceDto,
    userId: string,
    tenantId: string,
  ): Promise<InvoiceResponseDto> {
    this.logger.log(`Paying invoice ${invoiceId}`);

    const invoice = await this.invoiceRepository.findOne({
      where: {
        id: invoiceId,
        userId,
        tenantId,
        deletedAt: null,
      },
    });

    if (!invoice) {
      throw new NotFoundException('Invoice not found');
    }

    if (invoice.status === InvoiceStatus.PAID) {
      throw new BadRequestException('Invoice is already paid');
    }

    if (invoice.status !== InvoiceStatus.OPEN) {
      throw new BadRequestException('Invoice cannot be paid in its current status');
    }

    try {
      // Get payment method
      let paymentMethodId = request.paymentMethodId;
      if (!paymentMethodId) {
        const defaultPaymentMethod = await this.paymentMethodRepository.findOne({
          where: {
            userId,
            tenantId,
            isDefault: true,
            active: true,
          },
        });

        if (!defaultPaymentMethod) {
          throw new BadRequestException('No default payment method found');
        }

        paymentMethodId = defaultPaymentMethod.id;
      }

      const paymentMethod = await this.paymentMethodRepository.findOne({
        where: { id: paymentMethodId, userId, tenantId, active: true },
      });

      if (!paymentMethod) {
        throw new NotFoundException('Payment method not found');
      }

      // Create payment intent with Stripe
      const paymentIntent = await this.stripe.paymentIntents.create({
        amount: Math.round(invoice.amountDue * 100), // Convert to cents
        currency: invoice.currency.toLowerCase(),
        payment_method: paymentMethod.stripePaymentMethodId,
        confirm: true,
        automatic_payment_methods: {
          enabled: true,
          allow_redirects: 'never',
        },
        metadata: {
          invoiceId: invoice.id,
          tenantId,
          userId,
        },
      });

      // Create transaction record
      const transaction = this.transactionRepository.create({
        type: TransactionType.PAYMENT,
        status: paymentIntent.status === 'succeeded' ? TransactionStatus.SUCCEEDED : TransactionStatus.PENDING,
        amount: invoice.amountDue,
        currency: invoice.currency,
        description: `Payment for invoice ${invoice.invoiceNumber}`,
        invoiceId: invoice.id,
        paymentMethodId: paymentMethod.id,
        stripePaymentIntentId: paymentIntent.id,
        userId,
        tenantId,
        completedAt: paymentIntent.status === 'succeeded' ? new Date() : null,
      });

      await this.transactionRepository.save(transaction);

      // Update invoice
      if (paymentIntent.status === 'succeeded') {
        invoice.status = InvoiceStatus.PAID;
        invoice.amountPaid = invoice.amountDue;
        invoice.amountDue = 0;
        invoice.paidAt = new Date();
        invoice.paymentIntentId = paymentIntent.id;
        invoice.paymentMethodId = paymentMethod.id;
        await this.invoiceRepository.save(invoice);
      }

      return this.mapInvoiceToDto(invoice);
    } catch (error) {
      this.logger.error(`Failed to pay invoice: ${error.message}`, error.stack);
      throw new InternalServerErrorException('Failed to process payment');
    }
  }

  /**
   * Void an invoice
   */
  async voidInvoice(
    invoiceId: string,
    userId: string,
    tenantId: string,
  ): Promise<InvoiceResponseDto> {
    this.logger.log(`Voiding invoice ${invoiceId}`);

    const invoice = await this.invoiceRepository.findOne({
      where: {
        id: invoiceId,
        userId,
        tenantId,
        deletedAt: null,
      },
    });

    if (!invoice) {
      throw new NotFoundException('Invoice not found');
    }

    if (invoice.status === InvoiceStatus.PAID) {
      throw new BadRequestException('Cannot void a paid invoice');
    }

    invoice.status = InvoiceStatus.VOID;
    invoice.amountDue = 0;
    await this.invoiceRepository.save(invoice);

    // Void Stripe invoice if exists
    if (invoice.stripeInvoiceId) {
      try {
        await this.stripe.invoices.voidInvoice(invoice.stripeInvoiceId);
      } catch (error) {
        this.logger.error(`Failed to void Stripe invoice: ${error.message}`);
      }
    }

    return this.mapInvoiceToDto(invoice);
  }

  /**
   * Send invoice reminder
   */
  async sendReminder(invoiceId: string, userId: string, tenantId: string): Promise<void> {
    this.logger.log(`Sending reminder for invoice ${invoiceId}`);

    const invoice = await this.invoiceRepository.findOne({
      where: {
        id: invoiceId,
        userId,
        tenantId,
        status: InvoiceStatus.OPEN,
        deletedAt: null,
      },
    });

    if (!invoice) {
      throw new NotFoundException('Invoice not found or cannot send reminder');
    }

    // Update reminder tracking
    invoice.reminderSentCount += 1;
    invoice.lastReminderSentAt = new Date();
    await this.invoiceRepository.save(invoice);

    // TODO: Send email reminder via email service
    this.logger.log(`Reminder sent for invoice ${invoice.invoiceNumber}`);
  }

  /**
   * Generate PDF for invoice
   */
  async generateInvoicePdf(invoiceId: string, userId: string, tenantId: string): Promise<Buffer> {
    this.logger.log(`Generating PDF for invoice ${invoiceId}`);

    const invoice = await this.invoiceRepository.findOne({
      where: {
        id: invoiceId,
        userId,
        tenantId,
        deletedAt: null,
      },
    });

    if (!invoice) {
      throw new NotFoundException('Invoice not found');
    }

    return this.createPdfBuffer(invoice);
  }

  /**
   * Get invoice download URL
   */
  async getInvoiceDownloadUrl(
    invoiceId: string,
    userId: string,
    tenantId: string,
  ): Promise<InvoiceDownloadUrlResponseDto> {
    this.logger.log(`Getting download URL for invoice ${invoiceId}`);

    const invoice = await this.invoiceRepository.findOne({
      where: {
        id: invoiceId,
        userId,
        tenantId,
        deletedAt: null,
      },
    });

    if (!invoice) {
      throw new NotFoundException('Invoice not found');
    }

    // If Stripe invoice URL exists, return it
    if (invoice.hostedInvoiceUrl) {
      return {
        url: invoice.hostedInvoiceUrl,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      };
    }

    // Generate temporary download URL (in production, use S3 presigned URL)
    const url = `/api/v1/billing/invoices/${invoiceId}/pdf`;
    return {
      url,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
    };
  }

  /**
   * Helper: Generate unique invoice number
   */
  private async generateInvoiceNumber(): Promise<string> {
    const year = new Date().getFullYear();
    const month = String(new Date().getMonth() + 1).padStart(2, '0');

    // Get count of invoices this month
    const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    const count = await this.invoiceRepository.count({
      where: {
        createdAt: MoreThan(startOfMonth),
      },
    });

    const sequence = String(count + 1).padStart(4, '0');
    return `INV-${year}${month}-${sequence}`;
  }

  /**
   * Helper: Create Stripe invoice
   */
  private async createStripeInvoice(invoice: Invoice): Promise<void> {
    try {
      // This is a placeholder - in production, you'd need a Stripe customer ID
      this.logger.log(`Stripe invoice creation would happen here for ${invoice.invoiceNumber}`);
      // const stripeInvoice = await this.stripe.invoices.create({...});
      // invoice.stripeInvoiceId = stripeInvoice.id;
      // await this.invoiceRepository.save(invoice);
    } catch (error) {
      this.logger.error(`Failed to create Stripe invoice: ${error.message}`);
    }
  }

  /**
   * Helper: Create PDF buffer
   */
  private async createPdfBuffer(invoice: Invoice): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 50 });
      const chunks: Buffer[] = [];

      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      // Header
      doc.fontSize(20).text('INVOICE', { align: 'center' });
      doc.moveDown();

      // Invoice details
      doc.fontSize(12);
      doc.text(`Invoice Number: ${invoice.invoiceNumber}`);
      doc.text(`Date: ${invoice.createdAt.toLocaleDateString()}`);
      doc.text(`Due Date: ${invoice.dueDate?.toLocaleDateString() || 'N/A'}`);
      doc.moveDown();

      // Status
      doc.fontSize(14).text(`Status: ${invoice.status}`, { bold: true });
      doc.moveDown();

      // Line items table
      doc.fontSize(12).text('Line Items:', { underline: true });
      doc.moveDown(0.5);

      invoice.lineItems.forEach((item) => {
        doc.text(`${item.description}`);
        doc.text(`  Quantity: ${item.quantity} x $${item.unitAmount} = $${item.amount}`, {
          indent: 20,
        });
      });

      doc.moveDown();

      // Totals
      doc.text(`Subtotal: $${invoice.subtotal}`, { align: 'right' });
      doc.text(`Tax: $${invoice.tax}`, { align: 'right' });
      doc.fontSize(14).text(`Total: $${invoice.total}`, { align: 'right', bold: true });

      if (invoice.status === InvoiceStatus.PAID) {
        doc.moveDown();
        doc.fontSize(12).text(`Paid: $${invoice.amountPaid}`, { align: 'right' });
        doc.text(`Paid At: ${invoice.paidAt?.toLocaleDateString()}`, { align: 'right' });
      } else {
        doc.moveDown();
        doc.fontSize(12).text(`Amount Due: $${invoice.amountDue}`, { align: 'right' });
      }

      // Footer
      doc.moveDown(2);
      doc.fontSize(10).text('Thank you for your business!', { align: 'center' });

      doc.end();
    });
  }

  /**
   * Helper: Map entity to DTO
   */
  private mapInvoiceToDto(invoice: Invoice): InvoiceResponseDto {
    return {
      id: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
      status: invoice.status,
      stripeInvoiceId: invoice.stripeInvoiceId,
      subtotal: Number(invoice.subtotal),
      tax: Number(invoice.tax),
      total: Number(invoice.total),
      amountDue: Number(invoice.amountDue),
      amountPaid: Number(invoice.amountPaid),
      currency: invoice.currency,
      lineItems: invoice.lineItems,
      created: invoice.createdAt,
      dueDate: invoice.dueDate,
      paidAt: invoice.paidAt,
      periodStart: invoice.periodStart,
      periodEnd: invoice.periodEnd,
      paymentMethod: invoice.paymentMethod,
      paymentIntentId: invoice.paymentIntentId,
      invoicePdf: invoice.invoicePdf,
      hostedInvoiceUrl: invoice.hostedInvoiceUrl,
      description: invoice.description,
      customerEmail: invoice.customerEmail,
      customerName: invoice.customerName,
      metadata: invoice.metadata,
    };
  }
}
