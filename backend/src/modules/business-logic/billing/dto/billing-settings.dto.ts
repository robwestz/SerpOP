import { IsString, IsOptional, IsBoolean, IsObject, ValidateNested, IsNumber } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { BillingAddressDto } from './payment-method.dto';

/**
 * Billing Settings Response DTO
 */
export class BillingSettingsResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  autoPayEnabled: boolean;

  @ApiProperty()
  invoiceEmailEnabled: boolean;

  @ApiProperty()
  paymentReminderEnabled: boolean;

  @ApiPropertyOptional()
  billingEmail?: string;

  @ApiPropertyOptional()
  taxIdNumber?: string;

  @ApiPropertyOptional()
  companyName?: string;

  @ApiPropertyOptional({ type: BillingAddressDto })
  billingAddress?: BillingAddressDto;

  @ApiProperty()
  defaultCurrency: string;

  @ApiProperty()
  paymentTermsDays: number;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}

/**
 * Update Billing Settings Request DTO
 */
export class UpdateBillingSettingsDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  autoPayEnabled?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  invoiceEmailEnabled?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  paymentReminderEnabled?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  billingEmail?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  taxIdNumber?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  companyName?: string;

  @ApiPropertyOptional({ type: BillingAddressDto })
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => BillingAddressDto)
  billingAddress?: BillingAddressDto;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  defaultCurrency?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  paymentTermsDays?: number;
}
