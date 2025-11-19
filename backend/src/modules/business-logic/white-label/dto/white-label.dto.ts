import { IsString, IsEmail, IsOptional, IsBoolean, IsArray, IsEnum, IsNumber, IsObject } from 'class-validator';
import { LogoType, LogoPosition } from '../../white-label/entities/logo.entity';
import { DomainStatus } from '../../white-label/entities/domain.entity';
import { SectionType } from '../../white-label/entities/landing-page.entity';
import { EmailTemplateType, EmailBlock, EmailVariable } from '../../white-label/entities/email-template.entity';

// ============================================================================
// Branding DTOs
// ============================================================================

export class UpdateBrandingDto {
  @IsOptional()
  @IsString()
  brandName?: string;

  @IsOptional()
  @IsString()
  companyName?: string;

  @IsOptional()
  @IsEmail()
  supportEmail?: string;

  @IsOptional()
  @IsString()
  supportUrl?: string;

  @IsOptional()
  @IsObject()
  colors?: Record<string, any>;

  @IsOptional()
  @IsObject()
  fonts?: Record<string, any>;
}

export class UploadLogoDto {
  @IsEnum(LogoType)
  type: LogoType;

  @IsOptional()
  @IsEnum(LogoPosition)
  position?: LogoPosition;

  @IsString()
  altText: string;
}

export class UpdateCustomCSSDto {
  @IsString()
  css: string;
}

export class UpdateFontsDto {
  @IsObject()
  fonts: Record<string, any>;
}

export class GenerateColorPaletteDto {
  @IsString()
  baseColor: string;
}

export class ValidateColorContrastDto {
  @IsString()
  foreground: string;

  @IsString()
  background: string;
}

// ============================================================================
// Domain Management DTOs
// ============================================================================

export class CreateDomainDto {
  @IsString()
  domain: string;

  @IsOptional()
  @IsString()
  subdomain?: string;

  @IsOptional()
  @IsBoolean()
  isPrimary?: boolean;

  @IsEnum(['txt', 'cname'])
  verificationMethod: 'txt' | 'cname';
}

export class VerifyDomainDto {
  // Body is empty, domainId comes from URL param
}

export class SetPrimaryDomainDto {
  // Body is empty, domainId comes from URL param
}

export class CheckDomainHealthDto {
  // Body is empty, domainId comes from URL param
}

// ============================================================================
// Email Template DTOs
// ============================================================================

export class CreateEmailTemplateDto {
  @IsEnum(EmailTemplateType)
  type: EmailTemplateType;

  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsString()
  subject: string;

  @IsOptional()
  @IsString()
  preheader?: string;

  @IsString()
  fromName: string;

  @IsEmail()
  fromEmail: string;

  @IsOptional()
  @IsEmail()
  replyTo?: string;

  @IsArray()
  blocks: EmailBlock[];

  @IsOptional()
  @IsArray()
  variables?: EmailVariable[];
}

export class UpdateEmailTemplateDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  subject?: string;

  @IsOptional()
  @IsString()
  preheader?: string;

  @IsOptional()
  @IsArray()
  blocks?: EmailBlock[];

  @IsOptional()
  @IsString()
  html?: string;

  @IsOptional()
  @IsArray()
  variables?: EmailVariable[];
}

export class PreviewEmailTemplateDto {
  @IsObject()
  variables: Record<string, any>;
}

export class SendTestEmailDto {
  @IsEmail()
  recipientEmail: string;

  @IsObject()
  variables: Record<string, any>;
}

// ============================================================================
// Landing Page DTOs
// ============================================================================

export class CreateLandingPageDto {
  @IsString()
  name: string;

  @IsString()
  slug: string;

  @IsArray()
  sections: any[];

  @IsObject()
  seoSettings: Record<string, any>;
}

export class UpdateLandingPageDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsArray()
  sections?: any[];

  @IsOptional()
  @IsObject()
  seoSettings?: Record<string, any>;

  @IsOptional()
  @IsString()
  customCSS?: string;

  @IsOptional()
  @IsString()
  customJS?: string;
}

export class PublishLandingPageDto {
  @IsBoolean()
  publish: boolean;
}

export class DuplicateLandingPageDto {
  // Body is empty, pageId comes from URL param
}

export class UpdatePageAnalyticsDto {
  @IsOptional()
  @IsNumber()
  views?: number;

  @IsOptional()
  @IsNumber()
  uniqueVisitors?: number;

  @IsOptional()
  @IsNumber()
  bounceRate?: number;

  @IsOptional()
  @IsNumber()
  avgTimeOnPage?: number;

  @IsOptional()
  @IsNumber()
  conversions?: number;

  @IsOptional()
  @IsNumber()
  conversionRate?: number;

  @IsOptional()
  @IsArray()
  topReferrers?: { source: string; visits: number }[];

  @IsOptional()
  @IsArray()
  deviceBreakdown?: { device: string; percentage: number }[];
}

// ============================================================================
// Response DTOs
// ============================================================================

export class LogoResponseDto {
  id: string;
  type: LogoType;
  url: string;
  urlDark?: string;
  width: number;
  height: number;
  position: LogoPosition;
  altText: string;
  fileSize: number;
  format: string;
  uploadedAt: Date;
}

export class DomainResponseDto {
  id: string;
  domain: string;
  subdomain?: string;
  fullDomain: string;
  status: DomainStatus;
  isPrimary: boolean;
  verificationMethod: 'txt' | 'cname';
  verificationToken: string;
  verifiedAt?: Date;
  addedAt: Date;
}

export class EmailTemplateResponseDto {
  id: string;
  type: EmailTemplateType;
  name: string;
  description?: string;
  subject: string;
  preheader?: string;
  fromName: string;
  fromEmail: string;
  replyTo?: string;
  blocks: EmailBlock[];
  html?: string;
  variables?: EmailVariable[];
  version: number;
  isDefault: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export class LandingPageResponseDto {
  id: string;
  name: string;
  slug: string;
  sections: any[];
  seoSettings: Record<string, any>;
  customCSS?: string;
  customJS?: string;
  published: boolean;
  publishedAt?: Date;
  previewUrl: string;
  liveUrl?: string;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

export class ErrorResponseDto {
  statusCode: number;
  message: string;
  error?: string;
}
