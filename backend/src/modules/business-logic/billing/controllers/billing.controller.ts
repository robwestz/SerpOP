import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  Res,
  StreamableFile,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { Response } from 'express';
import { InvoiceService } from '../services/invoice.service';
import { PaymentProcessingService } from '../services/payment-processing.service';
import { CostAnalyticsService } from '../services/cost-analytics.service';
import {
  // Payment Method DTOs
  AddPaymentMethodDto,
  UpdatePaymentMethodDto,
  GetPaymentMethodsResponseDto,
  PaymentMethodResponseDto,
  AddPaymentMethodResponseDto,
  StripeSetupIntentResponseDto,
  // Invoice DTOs
  GetInvoicesRequestDto,
  GetInvoicesResponseDto,
  InvoiceResponseDto,
  PayInvoiceDto,
  GenerateInvoiceDto,
  InvoiceDownloadUrlResponseDto,
  // Transaction DTOs
  CreatePaymentDto,
  RefundPaymentDto,
  GetTransactionHistoryRequestDto,
  GetTransactionHistoryResponseDto,
  TransactionResponseDto,
  // Cost Analytics DTOs
  GetCostBreakdownRequestDto,
  GetCostBreakdownResponseDto,
  MonthlyCostSummaryResponseDto,
  CostProjectionsResponseDto,
  CostOptimizationTipDto,
  CostComparisonRequestDto,
  // Billing Settings DTOs
  BillingSettingsResponseDto,
  UpdateBillingSettingsDto,
  // Billing Summary DTOs
  BillingSummaryResponseDto,
  GetBillingHistoryRequestDto,
  GetBillingHistoryResponseDto,
} from '../dto';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../../../common/decorators/current-user.decorator';
import { CurrentTenant } from '../../../../common/decorators/current-tenant.decorator';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BillingSettings } from '../entities/billing-settings.entity';

/**
 * Billing Controller
 * Handles all billing-related API endpoints
 */
@ApiTags('Billing')
@Controller('billing')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT-auth')
export class BillingController {
  constructor(
    private readonly invoiceService: InvoiceService,
    private readonly paymentProcessingService: PaymentProcessingService,
    private readonly costAnalyticsService: CostAnalyticsService,
    @InjectRepository(BillingSettings)
    private billingSettingsRepository: Repository<BillingSettings>,
  ) {}

  // ============================================================================
  // Payment Methods Endpoints
  // ============================================================================

  @Post('stripe/setup-intent')
  @ApiOperation({ summary: 'Create Stripe setup intent for adding payment method' })
  @ApiResponse({ status: 201, type: StripeSetupIntentResponseDto })
  async createSetupIntent(
    @CurrentUser('id') userId: string,
    @CurrentTenant() tenantId: string,
  ): Promise<StripeSetupIntentResponseDto> {
    return this.paymentProcessingService.createSetupIntent(userId, tenantId);
  }

  @Get('payment-methods')
  @ApiOperation({ summary: 'Get all payment methods' })
  @ApiResponse({ status: 200, type: GetPaymentMethodsResponseDto })
  async getPaymentMethods(
    @CurrentUser('id') userId: string,
    @CurrentTenant() tenantId: string,
  ): Promise<GetPaymentMethodsResponseDto> {
    return this.paymentProcessingService.getPaymentMethods(userId, tenantId);
  }

  @Get('payment-methods/:id')
  @ApiOperation({ summary: 'Get a specific payment method' })
  @ApiResponse({ status: 200, type: PaymentMethodResponseDto })
  async getPaymentMethod(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @CurrentTenant() tenantId: string,
  ): Promise<PaymentMethodResponseDto> {
    return this.paymentProcessingService.getPaymentMethod(id, userId, tenantId);
  }

  @Post('payment-methods')
  @ApiOperation({ summary: 'Add a new payment method' })
  @ApiResponse({ status: 201, type: AddPaymentMethodResponseDto })
  async addPaymentMethod(
    @Body() dto: AddPaymentMethodDto,
    @CurrentUser('id') userId: string,
    @CurrentTenant() tenantId: string,
  ): Promise<AddPaymentMethodResponseDto> {
    return this.paymentProcessingService.addPaymentMethod(dto, userId, tenantId);
  }

  @Put('payment-methods/:id')
  @ApiOperation({ summary: 'Update a payment method' })
  @ApiResponse({ status: 200, type: PaymentMethodResponseDto })
  async updatePaymentMethod(
    @Param('id') id: string,
    @Body() dto: UpdatePaymentMethodDto,
    @CurrentUser('id') userId: string,
    @CurrentTenant() tenantId: string,
  ): Promise<PaymentMethodResponseDto> {
    return this.paymentProcessingService.updatePaymentMethod(id, dto, userId, tenantId);
  }

  @Post('payment-methods/:id/set-default')
  @ApiOperation({ summary: 'Set a payment method as default' })
  @ApiResponse({ status: 200, type: PaymentMethodResponseDto })
  async setDefaultPaymentMethod(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @CurrentTenant() tenantId: string,
  ): Promise<PaymentMethodResponseDto> {
    return this.paymentProcessingService.setDefaultPaymentMethod(id, userId, tenantId);
  }

  @Delete('payment-methods/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a payment method' })
  @ApiResponse({ status: 204, description: 'Payment method deleted' })
  async deletePaymentMethod(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @CurrentTenant() tenantId: string,
  ): Promise<void> {
    return this.paymentProcessingService.deletePaymentMethod(id, userId, tenantId);
  }

  // ============================================================================
  // Invoices Endpoints
  // ============================================================================

  @Get('invoices')
  @ApiOperation({ summary: 'Get invoices with filters' })
  @ApiResponse({ status: 200, type: GetInvoicesResponseDto })
  async getInvoices(
    @Query() query: GetInvoicesRequestDto,
    @CurrentUser('id') userId: string,
    @CurrentTenant() tenantId: string,
  ): Promise<GetInvoicesResponseDto> {
    return this.invoiceService.getInvoices(query, userId, tenantId);
  }

  @Get('invoices/:id')
  @ApiOperation({ summary: 'Get a specific invoice' })
  @ApiResponse({ status: 200, type: InvoiceResponseDto })
  async getInvoice(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @CurrentTenant() tenantId: string,
  ): Promise<InvoiceResponseDto> {
    return this.invoiceService.getInvoice(id, userId, tenantId);
  }

  @Post('invoices/generate')
  @ApiOperation({ summary: 'Generate a new invoice' })
  @ApiResponse({ status: 201, type: InvoiceResponseDto })
  async generateInvoice(
    @Body() dto: GenerateInvoiceDto,
    @CurrentUser('id') userId: string,
    @CurrentTenant() tenantId: string,
  ): Promise<InvoiceResponseDto> {
    return this.invoiceService.generateInvoice(dto, userId, tenantId);
  }

  @Post('invoices/:id/pay')
  @ApiOperation({ summary: 'Pay an invoice' })
  @ApiResponse({ status: 200, type: InvoiceResponseDto })
  async payInvoice(
    @Param('id') id: string,
    @Body() dto: PayInvoiceDto,
    @CurrentUser('id') userId: string,
    @CurrentTenant() tenantId: string,
  ): Promise<InvoiceResponseDto> {
    return this.invoiceService.payInvoice(id, dto, userId, tenantId);
  }

  @Post('invoices/:id/void')
  @ApiOperation({ summary: 'Void an invoice' })
  @ApiResponse({ status: 200, type: InvoiceResponseDto })
  async voidInvoice(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @CurrentTenant() tenantId: string,
  ): Promise<InvoiceResponseDto> {
    return this.invoiceService.voidInvoice(id, userId, tenantId);
  }

  @Post('invoices/:id/remind')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Send invoice reminder' })
  @ApiResponse({ status: 204, description: 'Reminder sent' })
  async sendInvoiceReminder(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @CurrentTenant() tenantId: string,
  ): Promise<void> {
    return this.invoiceService.sendReminder(id, userId, tenantId);
  }

  @Get('invoices/:id/pdf')
  @ApiOperation({ summary: 'Download invoice PDF' })
  @ApiResponse({ status: 200, description: 'PDF file' })
  async downloadInvoicePdf(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @CurrentTenant() tenantId: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    const pdfBuffer = await this.invoiceService.generateInvoicePdf(id, userId, tenantId);

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="invoice-${id}.pdf"`,
    });

    return new StreamableFile(pdfBuffer);
  }

  @Get('invoices/:id/download-url')
  @ApiOperation({ summary: 'Get invoice download URL' })
  @ApiResponse({ status: 200, type: InvoiceDownloadUrlResponseDto })
  async getInvoiceDownloadUrl(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @CurrentTenant() tenantId: string,
  ): Promise<InvoiceDownloadUrlResponseDto> {
    return this.invoiceService.getInvoiceDownloadUrl(id, userId, tenantId);
  }

  // ============================================================================
  // Transactions Endpoints
  // ============================================================================

  @Get('transactions')
  @ApiOperation({ summary: 'Get transaction history' })
  @ApiResponse({ status: 200, type: GetTransactionHistoryResponseDto })
  async getTransactionHistory(
    @Query() query: GetTransactionHistoryRequestDto,
    @CurrentUser('id') userId: string,
    @CurrentTenant() tenantId: string,
  ): Promise<GetTransactionHistoryResponseDto> {
    return this.paymentProcessingService.getTransactionHistory(query, userId, tenantId);
  }

  @Post('payments')
  @ApiOperation({ summary: 'Create a payment' })
  @ApiResponse({ status: 201, type: TransactionResponseDto })
  async createPayment(
    @Body() dto: CreatePaymentDto,
    @CurrentUser('id') userId: string,
    @CurrentTenant() tenantId: string,
  ): Promise<TransactionResponseDto> {
    return this.paymentProcessingService.createPayment(dto, userId, tenantId);
  }

  @Post('payments/:id/refund')
  @ApiOperation({ summary: 'Refund a payment' })
  @ApiResponse({ status: 200, type: TransactionResponseDto })
  async refundPayment(
    @Param('id') id: string,
    @Body() dto: RefundPaymentDto,
    @CurrentUser('id') userId: string,
    @CurrentTenant() tenantId: string,
  ): Promise<TransactionResponseDto> {
    return this.paymentProcessingService.refundPayment(id, dto, userId, tenantId);
  }

  @Post('transactions/:id/retry')
  @ApiOperation({ summary: 'Retry a failed transaction' })
  @ApiResponse({ status: 200, type: TransactionResponseDto })
  async retryTransaction(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @CurrentTenant() tenantId: string,
  ): Promise<TransactionResponseDto> {
    return this.paymentProcessingService.retryTransaction(id, userId, tenantId);
  }

  // ============================================================================
  // Cost Analytics Endpoints
  // ============================================================================

  @Get('cost-breakdown')
  @ApiOperation({ summary: 'Get cost breakdown and analytics' })
  @ApiResponse({ status: 200, type: GetCostBreakdownResponseDto })
  async getCostBreakdown(
    @Query() query: GetCostBreakdownRequestDto,
    @CurrentUser('id') userId: string,
    @CurrentTenant() tenantId: string,
  ): Promise<GetCostBreakdownResponseDto> {
    return this.costAnalyticsService.getCostBreakdown(query, userId, tenantId);
  }

  @Get('cost-breakdown/monthly')
  @ApiOperation({ summary: 'Get monthly cost summary' })
  @ApiResponse({ status: 200, type: MonthlyCostSummaryResponseDto })
  @ApiQuery({ name: 'year', required: false })
  @ApiQuery({ name: 'month', required: false })
  async getMonthlyCostSummary(
    @Query('year') year: number,
    @Query('month') month: number,
    @CurrentUser('id') userId: string,
    @CurrentTenant() tenantId: string,
  ): Promise<MonthlyCostSummaryResponseDto> {
    return this.costAnalyticsService.getMonthlyCostSummary(year, month, userId, tenantId);
  }

  @Get('cost-breakdown/projections')
  @ApiOperation({ summary: 'Get cost projections' })
  @ApiResponse({ status: 200, type: CostProjectionsResponseDto })
  async getCostProjections(
    @CurrentUser('id') userId: string,
    @CurrentTenant() tenantId: string,
  ): Promise<CostProjectionsResponseDto> {
    return this.costAnalyticsService.getCostProjections(userId, tenantId);
  }

  @Get('cost-breakdown/optimization-tips')
  @ApiOperation({ summary: 'Get cost optimization tips' })
  @ApiResponse({ status: 200, type: [CostOptimizationTipDto] })
  async getCostOptimizationTips(
    @CurrentUser('id') userId: string,
    @CurrentTenant() tenantId: string,
  ): Promise<CostOptimizationTipDto[]> {
    return this.costAnalyticsService.getCostOptimizationTips(userId, tenantId);
  }

  @Post('cost/compare')
  @ApiOperation({ summary: 'Compare costs between periods' })
  @ApiResponse({ status: 200 })
  async compareCosts(
    @Body() dto: CostComparisonRequestDto,
    @CurrentUser('id') userId: string,
    @CurrentTenant() tenantId: string,
  ): Promise<any> {
    return this.costAnalyticsService.compareCosts(
      dto.period1Start,
      dto.period1End,
      dto.period2Start,
      dto.period2End,
      userId,
      tenantId,
    );
  }

  // ============================================================================
  // Billing Settings Endpoints
  // ============================================================================

  @Get('settings')
  @ApiOperation({ summary: 'Get billing settings' })
  @ApiResponse({ status: 200, type: BillingSettingsResponseDto })
  async getBillingSettings(
    @CurrentUser('id') userId: string,
    @CurrentTenant() tenantId: string,
  ): Promise<BillingSettingsResponseDto> {
    const settings = await this.billingSettingsRepository.findOne({
      where: { tenantId },
    });

    if (!settings) {
      // Create default settings
      const defaultSettings = this.billingSettingsRepository.create({
        tenantId,
        autoPayEnabled: false,
        invoiceEmailEnabled: true,
        paymentReminderEnabled: true,
        defaultCurrency: 'USD',
        paymentTermsDays: 30,
      });
      return this.billingSettingsRepository.save(defaultSettings);
    }

    return settings;
  }

  @Put('settings')
  @ApiOperation({ summary: 'Update billing settings' })
  @ApiResponse({ status: 200, type: BillingSettingsResponseDto })
  async updateBillingSettings(
    @Body() dto: UpdateBillingSettingsDto,
    @CurrentUser('id') userId: string,
    @CurrentTenant() tenantId: string,
  ): Promise<BillingSettingsResponseDto> {
    let settings = await this.billingSettingsRepository.findOne({
      where: { tenantId },
    });

    if (!settings) {
      settings = this.billingSettingsRepository.create({ tenantId });
    }

    Object.assign(settings, dto);
    return this.billingSettingsRepository.save(settings);
  }

  // ============================================================================
  // Billing Summary & History Endpoints
  // ============================================================================

  @Get('summary')
  @ApiOperation({ summary: 'Get billing summary dashboard data' })
  @ApiResponse({ status: 200, type: BillingSummaryResponseDto })
  async getBillingSummary(
    @CurrentUser('id') userId: string,
    @CurrentTenant() tenantId: string,
  ): Promise<any> {
    // This is a comprehensive endpoint that combines multiple data sources
    const recentInvoices = await this.invoiceService.getInvoices(
      { limit: 5, sortBy: 'date', sortOrder: 'desc' },
      userId,
      tenantId,
    );

    const recentTransactions = await this.paymentProcessingService.getTransactionHistory(
      { limit: 5, sortBy: 'date', sortOrder: 'desc' },
      userId,
      tenantId,
    );

    const costBreakdown = await this.costAnalyticsService.getCostBreakdown(
      {},
      userId,
      tenantId,
    );

    return {
      summary: {
        currentPeriod: {
          start: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
          end: new Date(),
          amountSpent: costBreakdown.breakdown.totalAmount,
          projectedTotal: costBreakdown.projection.currentMonthEstimate,
        },
        nextBilling: {
          date: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1),
          estimatedAmount: costBreakdown.projection.nextMonthProjection,
        },
        yearToDate: {
          totalSpent: costBreakdown.monthlyData.reduce((sum, m) => sum + m.totalCost, 0),
          averageMonthly:
            costBreakdown.monthlyData.reduce((sum, m) => sum + m.totalCost, 0) /
            costBreakdown.monthlyData.length,
          invoiceCount: recentInvoices.total,
        },
        outstandingBalance: 0,
        availableCredits: 0,
        currency: 'USD',
      },
      recentInvoices: recentInvoices.invoices,
      recentTransactions: recentTransactions.transactions,
    };
  }

  @Get('history')
  @ApiOperation({ summary: 'Get billing history' })
  @ApiResponse({ status: 200, type: GetBillingHistoryResponseDto })
  async getBillingHistory(
    @Query() query: GetBillingHistoryRequestDto,
    @CurrentUser('id') userId: string,
    @CurrentTenant() tenantId: string,
  ): Promise<any> {
    // Combined view of invoices and transactions
    const invoices = await this.invoiceService.getInvoices(
      { limit: query.limit || 20, page: query.page || 1 },
      userId,
      tenantId,
    );

    const transactions = await this.paymentProcessingService.getTransactionHistory(
      { limit: query.limit || 20, page: query.page || 1 },
      userId,
      tenantId,
    );

    // Combine and sort by date
    const history = [
      ...invoices.invoices.map((inv) => ({
        id: inv.id,
        date: inv.created,
        type: 'invoice' as const,
        description: `Invoice ${inv.invoiceNumber}`,
        amount: inv.total,
        status: inv.status,
        invoice: inv,
      })),
      ...transactions.transactions.map((txn) => ({
        id: txn.id,
        date: txn.createdAt,
        type: 'payment' as const,
        description: txn.description,
        amount: txn.amount,
        status: txn.status,
        transaction: txn,
      })),
    ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    return {
      history,
      total: history.length,
      page: query.page || 1,
      limit: query.limit || 20,
      hasMore: false,
    };
  }

  @Get('history/export')
  @ApiOperation({ summary: 'Export billing history to CSV' })
  @ApiResponse({ status: 200, description: 'CSV file' })
  async exportBillingHistory(
    @Query() query: GetBillingHistoryRequestDto,
    @CurrentUser('id') userId: string,
    @CurrentTenant() tenantId: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    // Generate CSV export (placeholder implementation)
    const csv = 'Date,Type,Description,Amount,Status\n';

    res.set({
      'Content-Type': 'text/csv',
      'Content-Disposition': 'attachment; filename="billing-history.csv"',
    });

    return new StreamableFile(Buffer.from(csv));
  }
}
