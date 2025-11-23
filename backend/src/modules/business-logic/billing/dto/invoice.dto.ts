import { IsString, IsOptional, IsNumber, IsEnum, IsDate, IsArray, Min, Max } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { InvoiceStatus } from '../entities/invoice.entity';

/**
 * Invoice Filters DTO
 */
export class InvoiceFiltersDto {
  @ApiPropertyOptional({ enum: InvoiceStatus })
  @IsOptional()
  @IsEnum(InvoiceStatus)
  status?: InvoiceStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  startDate?: Date;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  endDate?: Date;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  minAmount?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  maxAmount?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string;
}

/**
 * Get Invoices Request DTO
 */
export class GetInvoicesRequestDto {
  @ApiPropertyOptional({ type: InvoiceFiltersDto })
  @IsOptional()
  @Type(() => InvoiceFiltersDto)
  filters?: InvoiceFiltersDto;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: 20 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;

  @ApiPropertyOptional({ enum: ['date', 'amount', 'status'], default: 'date' })
  @IsOptional()
  @IsString()
  sortBy?: 'date' | 'amount' | 'status';

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'desc' })
  @IsOptional()
  @IsString()
  sortOrder?: 'asc' | 'desc';
}

/**
 * Invoice Line Item DTO
 */
export class InvoiceLineItemDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  description: string;

  @ApiProperty()
  quantity: number;

  @ApiProperty()
  unitAmount: number;

  @ApiProperty()
  amount: number;

  @ApiProperty()
  currency: string;

  @ApiPropertyOptional()
  period?: {
    start: Date;
    end: Date;
  };

  @ApiPropertyOptional()
  prorated?: boolean;

  @ApiPropertyOptional()
  metadata?: Record<string, any>;
}

/**
 * Invoice Response DTO
 */
export class InvoiceResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  invoiceNumber: string;

  @ApiProperty({ enum: InvoiceStatus })
  status: InvoiceStatus;

  @ApiPropertyOptional()
  stripeInvoiceId?: string;

  @ApiProperty()
  subtotal: number;

  @ApiProperty()
  tax: number;

  @ApiProperty()
  total: number;

  @ApiProperty()
  amountDue: number;

  @ApiProperty()
  amountPaid: number;

  @ApiProperty()
  currency: string;

  @ApiProperty({ type: [InvoiceLineItemDto] })
  lineItems: InvoiceLineItemDto[];

  @ApiProperty()
  created: Date;

  @ApiPropertyOptional()
  dueDate?: Date;

  @ApiPropertyOptional()
  paidAt?: Date;

  @ApiProperty()
  periodStart: Date;

  @ApiProperty()
  periodEnd: Date;

  @ApiPropertyOptional()
  paymentMethod?: any;

  @ApiPropertyOptional()
  paymentIntentId?: string;

  @ApiPropertyOptional()
  invoicePdf?: string;

  @ApiPropertyOptional()
  hostedInvoiceUrl?: string;

  @ApiPropertyOptional()
  description?: string;

  @ApiPropertyOptional()
  customerEmail?: string;

  @ApiPropertyOptional()
  customerName?: string;

  @ApiPropertyOptional()
  metadata?: Record<string, any>;
}

/**
 * Get Invoices Response DTO
 */
export class GetInvoicesResponseDto {
  @ApiProperty({ type: [InvoiceResponseDto] })
  invoices: InvoiceResponseDto[];

  @ApiProperty()
  total: number;

  @ApiProperty()
  page: number;

  @ApiProperty()
  limit: number;

  @ApiProperty()
  hasMore: boolean;
}

/**
 * Pay Invoice Request DTO
 */
export class PayInvoiceDto {
  @ApiPropertyOptional({ description: 'Payment Method ID to use for payment' })
  @IsOptional()
  @IsString()
  paymentMethodId?: string;
}

/**
 * Generate Invoice Request DTO
 */
export class GenerateInvoiceDto {
  @ApiPropertyOptional({ description: 'User ID to generate invoice for' })
  @IsOptional()
  @IsString()
  userId?: string;

  @ApiPropertyOptional({ description: 'Subscription ID to generate invoice for' })
  @IsOptional()
  @IsString()
  subscriptionId?: string;

  @ApiProperty({ description: 'Period start date' })
  @Type(() => Date)
  @IsDate()
  periodStart: Date;

  @ApiProperty({ description: 'Period end date' })
  @Type(() => Date)
  @IsDate()
  periodEnd: Date;

  @ApiPropertyOptional({ description: 'Additional line items', type: [InvoiceLineItemDto] })
  @IsOptional()
  @IsArray()
  additionalLineItems?: InvoiceLineItemDto[];
}

/**
 * Invoice Download URL Response DTO
 */
export class InvoiceDownloadUrlResponseDto {
  @ApiProperty()
  url: string;

  @ApiPropertyOptional()
  expiresAt?: Date;
}
