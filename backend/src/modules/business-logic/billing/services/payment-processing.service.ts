import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan } from 'typeorm';
import { PaymentMethod, PaymentMethodType, CardBrand } from '../entities/payment-method.entity';
import { Transaction, TransactionType, TransactionStatus } from '../entities/transaction.entity';
import {
  AddPaymentMethodDto,
  UpdatePaymentMethodDto,
  PaymentMethodResponseDto,
  GetPaymentMethodsResponseDto,
  AddPaymentMethodResponseDto,
  StripeSetupIntentResponseDto,
  CreatePaymentDto,
  RefundPaymentDto,
  TransactionResponseDto,
  GetTransactionHistoryRequestDto,
  GetTransactionHistoryResponseDto,
} from '../dto';
import Stripe from 'stripe';
import { Cron, CronExpression } from '@nestjs/schedule';

/**
 * Payment Processing Service
 * Handles payment methods, transactions, and payment processing
 */
@Injectable()
export class PaymentProcessingService {
  private readonly logger = new Logger(PaymentProcessingService.name);
  private stripe: Stripe;

  constructor(
    @InjectRepository(PaymentMethod)
    private paymentMethodRepository: Repository<PaymentMethod>,
    @InjectRepository(Transaction)
    private transactionRepository: Repository<Transaction>,
  ) {
    // Initialize Stripe
    this.stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
      apiVersion: '2024-11-20.acacia',
    });
  }

  /**
   * Create Stripe Setup Intent for adding payment method
   */
  async createSetupIntent(userId: string, tenantId: string): Promise<StripeSetupIntentResponseDto> {
    this.logger.log(`Creating setup intent for user ${userId}`);

    try {
      const setupIntent = await this.stripe.setupIntents.create({
        payment_method_types: ['card'],
        metadata: {
          userId,
          tenantId,
        },
      });

      return {
        clientSecret: setupIntent.client_secret!,
        setupIntentId: setupIntent.id,
        status: setupIntent.status,
      };
    } catch (error) {
      this.logger.error(`Failed to create setup intent: ${error.message}`, error.stack);
      throw new InternalServerErrorException('Failed to create setup intent');
    }
  }

  /**
   * Add a new payment method
   */
  async addPaymentMethod(
    request: AddPaymentMethodDto,
    userId: string,
    tenantId: string,
  ): Promise<AddPaymentMethodResponseDto> {
    this.logger.log(`Adding payment method for user ${userId}`);

    try {
      // Retrieve payment method from Stripe
      const stripePaymentMethod = await this.stripe.paymentMethods.retrieve(
        request.stripePaymentMethodId,
      );

      // Determine payment method type and extract details
      let type: PaymentMethodType = PaymentMethodType.OTHER;
      let card: any = null;
      let bankAccount: any = null;

      if (stripePaymentMethod.type === 'card' && stripePaymentMethod.card) {
        type = PaymentMethodType.CARD;
        card = {
          brand: this.mapCardBrand(stripePaymentMethod.card.brand),
          last4: stripePaymentMethod.card.last4,
          expMonth: stripePaymentMethod.card.exp_month,
          expYear: stripePaymentMethod.card.exp_year,
          funding: stripePaymentMethod.card.funding,
          country: stripePaymentMethod.card.country,
          fingerprint: stripePaymentMethod.card.fingerprint,
        };
      } else if (stripePaymentMethod.type === 'us_bank_account') {
        type = PaymentMethodType.BANK_ACCOUNT;
        // Bank account details would be extracted here
      }

      // If set as default, unset other default payment methods
      if (request.setAsDefault) {
        await this.paymentMethodRepository.update(
          { userId, tenantId, isDefault: true },
          { isDefault: false },
        );
      }

      // Create payment method
      const paymentMethod = this.paymentMethodRepository.create({
        type,
        isDefault: request.setAsDefault || false,
        stripePaymentMethodId: request.stripePaymentMethodId,
        card,
        bankAccount,
        billingDetails: request.billingDetails || stripePaymentMethod.billing_details,
        userId,
        tenantId,
        active: true,
      });

      const savedPaymentMethod = await this.paymentMethodRepository.save(paymentMethod);

      return {
        paymentMethod: this.mapPaymentMethodToDto(savedPaymentMethod),
        requiresAction: false,
      };
    } catch (error) {
      this.logger.error(`Failed to add payment method: ${error.message}`, error.stack);
      throw new InternalServerErrorException('Failed to add payment method');
    }
  }

  /**
   * Get all payment methods for a user
   */
  async getPaymentMethods(
    userId: string,
    tenantId: string,
  ): Promise<GetPaymentMethodsResponseDto> {
    this.logger.log(`Getting payment methods for user ${userId}`);

    const paymentMethods = await this.paymentMethodRepository.find({
      where: {
        userId,
        tenantId,
        active: true,
        deletedAt: null,
      },
      order: {
        isDefault: 'DESC',
        createdAt: 'DESC',
      },
    });

    const defaultPaymentMethod = paymentMethods.find((pm) => pm.isDefault);

    return {
      paymentMethods: paymentMethods.map((pm) => this.mapPaymentMethodToDto(pm)),
      defaultPaymentMethodId: defaultPaymentMethod?.id,
    };
  }

  /**
   * Get a specific payment method
   */
  async getPaymentMethod(
    paymentMethodId: string,
    userId: string,
    tenantId: string,
  ): Promise<PaymentMethodResponseDto> {
    this.logger.log(`Getting payment method ${paymentMethodId}`);

    const paymentMethod = await this.paymentMethodRepository.findOne({
      where: {
        id: paymentMethodId,
        userId,
        tenantId,
        active: true,
        deletedAt: null,
      },
    });

    if (!paymentMethod) {
      throw new NotFoundException('Payment method not found');
    }

    return this.mapPaymentMethodToDto(paymentMethod);
  }

  /**
   * Update a payment method
   */
  async updatePaymentMethod(
    paymentMethodId: string,
    request: UpdatePaymentMethodDto,
    userId: string,
    tenantId: string,
  ): Promise<PaymentMethodResponseDto> {
    this.logger.log(`Updating payment method ${paymentMethodId}`);

    const paymentMethod = await this.paymentMethodRepository.findOne({
      where: {
        id: paymentMethodId,
        userId,
        tenantId,
        active: true,
        deletedAt: null,
      },
    });

    if (!paymentMethod) {
      throw new NotFoundException('Payment method not found');
    }

    // Update billing details if provided
    if (request.billingDetails) {
      paymentMethod.billingDetails = {
        ...paymentMethod.billingDetails,
        ...request.billingDetails,
      };

      // Update Stripe payment method
      try {
        await this.stripe.paymentMethods.update(paymentMethod.stripePaymentMethodId, {
          billing_details: request.billingDetails as any,
        });
      } catch (error) {
        this.logger.error(`Failed to update Stripe payment method: ${error.message}`);
      }
    }

    // Set as default if requested
    if (request.setAsDefault) {
      await this.paymentMethodRepository.update(
        { userId, tenantId, isDefault: true },
        { isDefault: false },
      );
      paymentMethod.isDefault = true;
    }

    const updatedPaymentMethod = await this.paymentMethodRepository.save(paymentMethod);
    return this.mapPaymentMethodToDto(updatedPaymentMethod);
  }

  /**
   * Set a payment method as default
   */
  async setDefaultPaymentMethod(
    paymentMethodId: string,
    userId: string,
    tenantId: string,
  ): Promise<PaymentMethodResponseDto> {
    this.logger.log(`Setting payment method ${paymentMethodId} as default`);

    const paymentMethod = await this.paymentMethodRepository.findOne({
      where: {
        id: paymentMethodId,
        userId,
        tenantId,
        active: true,
        deletedAt: null,
      },
    });

    if (!paymentMethod) {
      throw new NotFoundException('Payment method not found');
    }

    // Unset all other default payment methods
    await this.paymentMethodRepository.update(
      { userId, tenantId, isDefault: true },
      { isDefault: false },
    );

    paymentMethod.isDefault = true;
    const updatedPaymentMethod = await this.paymentMethodRepository.save(paymentMethod);

    return this.mapPaymentMethodToDto(updatedPaymentMethod);
  }

  /**
   * Delete a payment method
   */
  async deletePaymentMethod(
    paymentMethodId: string,
    userId: string,
    tenantId: string,
  ): Promise<void> {
    this.logger.log(`Deleting payment method ${paymentMethodId}`);

    const paymentMethod = await this.paymentMethodRepository.findOne({
      where: {
        id: paymentMethodId,
        userId,
        tenantId,
        active: true,
        deletedAt: null,
      },
    });

    if (!paymentMethod) {
      throw new NotFoundException('Payment method not found');
    }

    // Soft delete
    paymentMethod.active = false;
    paymentMethod.deletedAt = new Date();
    await this.paymentMethodRepository.save(paymentMethod);

    // Detach from Stripe customer
    try {
      await this.stripe.paymentMethods.detach(paymentMethod.stripePaymentMethodId);
    } catch (error) {
      this.logger.error(`Failed to detach Stripe payment method: ${error.message}`);
    }
  }

  /**
   * Create a payment
   */
  async createPayment(
    request: CreatePaymentDto,
    userId: string,
    tenantId: string,
  ): Promise<TransactionResponseDto> {
    this.logger.log(`Creating payment for user ${userId}`);

    try {
      // Get payment method
      const paymentMethod = await this.paymentMethodRepository.findOne({
        where: {
          id: request.paymentMethodId,
          userId,
          tenantId,
          active: true,
        },
      });

      if (!paymentMethod && request.paymentMethodId) {
        throw new NotFoundException('Payment method not found');
      }

      // Create payment intent
      const paymentIntent = await this.stripe.paymentIntents.create({
        amount: request.amount,
        currency: request.currency.toLowerCase(),
        payment_method: paymentMethod?.stripePaymentMethodId,
        confirm: paymentMethod ? true : false,
        automatic_payment_methods: paymentMethod
          ? undefined
          : {
              enabled: true,
            },
        description: request.description,
        metadata: {
          userId,
          tenantId,
          invoiceId: request.invoiceId || '',
          ...request.metadata,
        },
      });

      // Create transaction record
      const transaction = this.transactionRepository.create({
        type: TransactionType.PAYMENT,
        status:
          paymentIntent.status === 'succeeded'
            ? TransactionStatus.SUCCEEDED
            : TransactionStatus.PENDING,
        amount: request.amount / 100, // Convert from cents
        currency: request.currency,
        description: request.description || 'Payment',
        invoiceId: request.invoiceId,
        paymentMethodId: paymentMethod?.id,
        stripePaymentIntentId: paymentIntent.id,
        userId,
        tenantId,
        completedAt: paymentIntent.status === 'succeeded' ? new Date() : null,
        metadata: request.metadata,
      });

      const savedTransaction = await this.transactionRepository.save(transaction);
      return this.mapTransactionToDto(savedTransaction);
    } catch (error) {
      this.logger.error(`Failed to create payment: ${error.message}`, error.stack);
      throw new InternalServerErrorException('Failed to process payment');
    }
  }

  /**
   * Refund a payment
   */
  async refundPayment(
    transactionId: string,
    request: RefundPaymentDto,
    userId: string,
    tenantId: string,
  ): Promise<TransactionResponseDto> {
    this.logger.log(`Refunding transaction ${transactionId}`);

    const transaction = await this.transactionRepository.findOne({
      where: {
        id: transactionId,
        userId,
        tenantId,
        type: TransactionType.PAYMENT,
        status: TransactionStatus.SUCCEEDED,
      },
    });

    if (!transaction) {
      throw new NotFoundException('Transaction not found or cannot be refunded');
    }

    try {
      // Create refund in Stripe
      const refund = await this.stripe.refunds.create({
        payment_intent: transaction.stripePaymentIntentId!,
        amount: request.amount ? Math.round(request.amount * 100) : undefined,
        reason: request.reason as any,
      });

      // Create refund transaction record
      const refundTransaction = this.transactionRepository.create({
        type: TransactionType.REFUND,
        status: refund.status === 'succeeded' ? TransactionStatus.SUCCEEDED : TransactionStatus.PENDING,
        amount: refund.amount / 100,
        currency: transaction.currency,
        description: `Refund for ${transaction.description}`,
        invoiceId: transaction.invoiceId,
        stripeRefundId: refund.id,
        stripePaymentIntentId: transaction.stripePaymentIntentId,
        userId,
        tenantId,
        completedAt: refund.status === 'succeeded' ? new Date() : null,
        metadata: { originalTransactionId: transactionId, reason: request.reason },
      });

      const savedRefund = await this.transactionRepository.save(refundTransaction);
      return this.mapTransactionToDto(savedRefund);
    } catch (error) {
      this.logger.error(`Failed to refund payment: ${error.message}`, error.stack);
      throw new InternalServerErrorException('Failed to process refund');
    }
  }

  /**
   * Get transaction history
   */
  async getTransactionHistory(
    request: GetTransactionHistoryRequestDto,
    userId: string,
    tenantId: string,
  ): Promise<GetTransactionHistoryResponseDto> {
    this.logger.log(`Getting transaction history for user ${userId}`);

    const { filters = {}, page = 1, limit = 20, sortBy = 'date', sortOrder = 'desc' } = request;

    // Build query
    const queryBuilder = this.transactionRepository
      .createQueryBuilder('transaction')
      .where('transaction.userId = :userId', { userId })
      .andWhere('transaction.tenantId = :tenantId', { tenantId })
      .andWhere('transaction.deletedAt IS NULL');

    // Apply filters
    if (filters.type) {
      queryBuilder.andWhere('transaction.type = :type', { type: filters.type });
    }

    if (filters.status) {
      queryBuilder.andWhere('transaction.status = :status', { status: filters.status });
    }

    if (filters.startDate) {
      queryBuilder.andWhere('transaction.createdAt >= :startDate', {
        startDate: filters.startDate,
      });
    }

    if (filters.endDate) {
      queryBuilder.andWhere('transaction.createdAt <= :endDate', {
        endDate: filters.endDate,
      });
    }

    if (filters.minAmount !== undefined) {
      queryBuilder.andWhere('transaction.amount >= :minAmount', {
        minAmount: filters.minAmount,
      });
    }

    if (filters.maxAmount !== undefined) {
      queryBuilder.andWhere('transaction.amount <= :maxAmount', {
        maxAmount: filters.maxAmount,
      });
    }

    if (filters.search) {
      queryBuilder.andWhere('transaction.description ILIKE :search', {
        search: `%${filters.search}%`,
      });
    }

    // Apply sorting
    const sortColumn =
      sortBy === 'date'
        ? 'transaction.createdAt'
        : sortBy === 'amount'
          ? 'transaction.amount'
          : 'transaction.type';
    queryBuilder.orderBy(sortColumn, sortOrder.toUpperCase() as 'ASC' | 'DESC');

    // Get total count
    const total = await queryBuilder.getCount();

    // Apply pagination
    const skip = (page - 1) * limit;
    queryBuilder.skip(skip).take(limit);

    // Execute query
    const transactions = await queryBuilder.getMany();

    return {
      transactions: transactions.map((t) => this.mapTransactionToDto(t)),
      total,
      page,
      limit,
      hasMore: skip + transactions.length < total,
    };
  }

  /**
   * Retry a failed transaction
   */
  async retryTransaction(
    transactionId: string,
    userId: string,
    tenantId: string,
  ): Promise<TransactionResponseDto> {
    this.logger.log(`Retrying transaction ${transactionId}`);

    const transaction = await this.transactionRepository.findOne({
      where: {
        id: transactionId,
        userId,
        tenantId,
        status: TransactionStatus.FAILED,
      },
      relations: ['paymentMethod'],
    });

    if (!transaction) {
      throw new NotFoundException('Transaction not found or cannot be retried');
    }

    if (transaction.retryCount >= transaction.maxRetries) {
      throw new BadRequestException('Maximum retry attempts reached');
    }

    // Retry the payment
    try {
      const paymentIntent = await this.stripe.paymentIntents.create({
        amount: Math.round(transaction.amount * 100),
        currency: transaction.currency.toLowerCase(),
        payment_method: transaction.paymentMethod?.stripePaymentMethodId,
        confirm: true,
        automatic_payment_methods: {
          enabled: true,
          allow_redirects: 'never',
        },
        metadata: {
          originalTransactionId: transactionId,
          userId,
          tenantId,
        },
      });

      transaction.status =
        paymentIntent.status === 'succeeded'
          ? TransactionStatus.SUCCEEDED
          : TransactionStatus.PENDING;
      transaction.retryCount += 1;
      transaction.stripePaymentIntentId = paymentIntent.id;
      transaction.completedAt = paymentIntent.status === 'succeeded' ? new Date() : null;

      const updatedTransaction = await this.transactionRepository.save(transaction);
      return this.mapTransactionToDto(updatedTransaction);
    } catch (error) {
      this.logger.error(`Failed to retry transaction: ${error.message}`, error.stack);
      throw new InternalServerErrorException('Failed to retry payment');
    }
  }

  /**
   * Cron job to retry failed payments
   */
  @Cron(CronExpression.EVERY_HOUR)
  async retryFailedPayments() {
    this.logger.log('Running automatic retry for failed payments');

    const failedTransactions = await this.transactionRepository.find({
      where: {
        status: TransactionStatus.FAILED,
        nextRetryAt: LessThan(new Date()),
      },
      take: 100,
    });

    for (const transaction of failedTransactions) {
      if (transaction.retryCount < transaction.maxRetries) {
        try {
          await this.retryTransaction(transaction.id, transaction.userId, transaction.tenantId);
        } catch (error) {
          this.logger.error(
            `Failed to auto-retry transaction ${transaction.id}: ${error.message}`,
          );
        }
      }
    }
  }

  /**
   * Helper: Map card brand
   */
  private mapCardBrand(brand: string): CardBrand {
    const brandMap: Record<string, CardBrand> = {
      visa: CardBrand.VISA,
      mastercard: CardBrand.MASTERCARD,
      amex: CardBrand.AMEX,
      discover: CardBrand.DISCOVER,
      diners: CardBrand.DINERS,
      jcb: CardBrand.JCB,
      unionpay: CardBrand.UNIONPAY,
    };

    return brandMap[brand.toLowerCase()] || CardBrand.UNKNOWN;
  }

  /**
   * Helper: Map payment method to DTO
   */
  private mapPaymentMethodToDto(paymentMethod: PaymentMethod): PaymentMethodResponseDto {
    return {
      id: paymentMethod.id,
      type: paymentMethod.type,
      isDefault: paymentMethod.isDefault,
      stripePaymentMethodId: paymentMethod.stripePaymentMethodId,
      card: paymentMethod.card,
      bankAccount: paymentMethod.bankAccount,
      billingDetails: paymentMethod.billingDetails,
      createdAt: paymentMethod.createdAt,
      updatedAt: paymentMethod.updatedAt,
    };
  }

  /**
   * Helper: Map transaction to DTO
   */
  private mapTransactionToDto(transaction: Transaction): TransactionResponseDto {
    return {
      id: transaction.id,
      type: transaction.type,
      status: transaction.status,
      amount: Number(transaction.amount),
      currency: transaction.currency,
      description: transaction.description,
      createdAt: transaction.createdAt,
      completedAt: transaction.completedAt,
      invoiceId: transaction.invoiceId,
      subscriptionId: transaction.subscriptionId,
      paymentMethodId: transaction.paymentMethodId,
      stripeChargeId: transaction.stripeChargeId,
      stripeRefundId: transaction.stripeRefundId,
      stripePaymentIntentId: transaction.stripePaymentIntentId,
      failureCode: transaction.failureCode,
      failureMessage: transaction.failureMessage,
      metadata: transaction.metadata,
    };
  }
}
