import { IsString, IsOptional, IsBoolean, IsObject, ValidateNested } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { PaymentMethodType, CardBrand } from '../entities/payment-method.entity';

/**
 * Billing Address DTO
 */
export class BillingAddressDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  line1?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  line2?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  state?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  postalCode?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  country?: string;
}

/**
 * Billing Details DTO
 */
export class BillingDetailsDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  email?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({ type: BillingAddressDto })
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => BillingAddressDto)
  address?: BillingAddressDto;
}

/**
 * Add Payment Method Request DTO
 */
export class AddPaymentMethodDto {
  @ApiProperty({ description: 'Stripe Payment Method ID' })
  @IsString()
  stripePaymentMethodId: string;

  @ApiPropertyOptional({ description: 'Set as default payment method', default: false })
  @IsOptional()
  @IsBoolean()
  setAsDefault?: boolean;

  @ApiPropertyOptional({ type: BillingDetailsDto })
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => BillingDetailsDto)
  billingDetails?: BillingDetailsDto;
}

/**
 * Update Payment Method Request DTO
 */
export class UpdatePaymentMethodDto {
  @ApiPropertyOptional({ type: BillingDetailsDto })
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => BillingDetailsDto)
  billingDetails?: BillingDetailsDto;

  @ApiPropertyOptional({ description: 'Set as default payment method' })
  @IsOptional()
  @IsBoolean()
  setAsDefault?: boolean;
}

/**
 * Payment Method Response DTO
 */
export class PaymentMethodResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ enum: PaymentMethodType })
  type: PaymentMethodType;

  @ApiProperty()
  isDefault: boolean;

  @ApiProperty()
  stripePaymentMethodId: string;

  @ApiPropertyOptional()
  card?: {
    brand: CardBrand;
    last4: string;
    expMonth: number;
    expYear: number;
    funding: 'credit' | 'debit' | 'prepaid' | 'unknown';
    country?: string;
  };

  @ApiPropertyOptional()
  bankAccount?: {
    bankName?: string;
    last4: string;
    accountType: 'checking' | 'savings';
    country: string;
  };

  @ApiPropertyOptional({ type: BillingDetailsDto })
  billingDetails?: BillingDetailsDto;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}

/**
 * Get Payment Methods Response DTO
 */
export class GetPaymentMethodsResponseDto {
  @ApiProperty({ type: [PaymentMethodResponseDto] })
  paymentMethods: PaymentMethodResponseDto[];

  @ApiPropertyOptional()
  defaultPaymentMethodId?: string;
}

/**
 * Add Payment Method Response DTO
 */
export class AddPaymentMethodResponseDto {
  @ApiProperty({ type: PaymentMethodResponseDto })
  paymentMethod: PaymentMethodResponseDto;

  @ApiProperty()
  requiresAction: boolean;

  @ApiPropertyOptional()
  clientSecret?: string;
}

/**
 * Stripe Setup Intent Response DTO
 */
export class StripeSetupIntentResponseDto {
  @ApiProperty()
  clientSecret: string;

  @ApiProperty()
  setupIntentId: string;

  @ApiProperty()
  status: string;
}
