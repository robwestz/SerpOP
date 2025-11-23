import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { InvoiceResponseDto } from './invoice.dto';
import { TransactionResponseDto } from './transaction.dto';
import { PaymentMethodResponseDto } from './payment-method.dto';

/**
 * Billing Summary Response DTO
 */
export class BillingSummaryResponseDto {
  @ApiProperty()
  summary: {
    currentPeriod: {
      start: Date;
      end: Date;
      amountSpent: number;
      projectedTotal: number;
    };
    nextBilling: {
      date: Date;
      estimatedAmount: number;
      paymentMethod?: PaymentMethodResponseDto;
    };
    yearToDate: {
      totalSpent: number;
      averageMonthly: number;
      invoiceCount: number;
    };
    outstandingBalance: number;
    availableCredits: number;
    currency: string;
  };

  @ApiProperty({ type: [InvoiceResponseDto] })
  recentInvoices: InvoiceResponseDto[];

  @ApiProperty({ type: [TransactionResponseDto] })
  recentTransactions: TransactionResponseDto[];
}

/**
 * Billing History Entry DTO
 */
export class BillingHistoryEntryDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  date: Date;

  @ApiProperty({ enum: ['invoice', 'payment', 'refund', 'adjustment'] })
  type: 'invoice' | 'payment' | 'refund' | 'adjustment';

  @ApiProperty()
  description: string;

  @ApiProperty()
  amount: number;

  @ApiProperty()
  status: string;

  @ApiPropertyOptional({ type: InvoiceResponseDto })
  invoice?: InvoiceResponseDto;

  @ApiPropertyOptional({ type: TransactionResponseDto })
  transaction?: TransactionResponseDto;

  @ApiPropertyOptional()
  metadata?: Record<string, any>;
}

/**
 * Billing History Filters DTO
 */
export class BillingHistoryFiltersDto {
  @ApiPropertyOptional({ enum: ['invoice', 'payment', 'refund', 'adjustment'] })
  type?: 'invoice' | 'payment' | 'refund' | 'adjustment';

  @ApiPropertyOptional()
  startDate?: Date;

  @ApiPropertyOptional()
  endDate?: Date;

  @ApiPropertyOptional()
  status?: string;

  @ApiPropertyOptional()
  search?: string;
}

/**
 * Get Billing History Request DTO
 */
export class GetBillingHistoryRequestDto {
  @ApiPropertyOptional({ type: BillingHistoryFiltersDto })
  filters?: BillingHistoryFiltersDto;

  @ApiPropertyOptional({ default: 1 })
  page?: number;

  @ApiPropertyOptional({ default: 20 })
  limit?: number;
}

/**
 * Get Billing History Response DTO
 */
export class GetBillingHistoryResponseDto {
  @ApiProperty({ type: [BillingHistoryEntryDto] })
  history: BillingHistoryEntryDto[];

  @ApiProperty()
  total: number;

  @ApiProperty()
  page: number;

  @ApiProperty()
  limit: number;

  @ApiProperty()
  hasMore: boolean;
}
