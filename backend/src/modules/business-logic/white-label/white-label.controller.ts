import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  ParseFilePipe,
  MaxFileSizeValidator,
  FileTypeValidator,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiConsumes, ApiParam } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentTenant } from '../tenant/decorators/current-tenant.decorator';
import { BrandingService } from './services/branding.service';
import { DomainService } from './services/domain.service';
import { EmailTemplateService } from './services/email-template.service';
import { LandingPageService } from './services/landing-page.service';
import {
  UpdateBrandingDto,
  UploadLogoDto,
  UpdateCustomCSSDto,
  UpdateFontsDto,
  GenerateColorPaletteDto,
  ValidateColorContrastDto,
  CreateDomainDto,
  CreateEmailTemplateDto,
  UpdateEmailTemplateDto,
  PreviewEmailTemplateDto,
  SendTestEmailDto,
  CreateLandingPageDto,
  UpdateLandingPageDto,
  PublishLandingPageDto,
  UpdatePageAnalyticsDto,
} from './dto/white-label.dto';
import { LogoType, LogoPosition } from '../white-label/entities/logo.entity';
import { EmailTemplateType } from '../white-label/entities/email-template.entity';

/**
 * White-Label Controller
 * Complete API endpoints for white-label system
 * ~100+ LOC
 */
@ApiTags('white-label')
@Controller('api/v1/white-label')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class WhiteLabelControllerV1 {
  constructor(
    private readonly brandingService: BrandingService,
    private readonly domainService: DomainService,
    private readonly emailTemplateService: EmailTemplateService,
    private readonly landingPageService: LandingPageService,
  ) {}

  // ============================================================================
  // Branding Endpoints
  // ============================================================================

  /**
   * Get branding configuration
   */
  @Get('branding')
  @ApiOperation({ summary: 'Get branding configuration' })
  @ApiResponse({ status: 200, description: 'Branding retrieved' })
  async getBranding(@CurrentTenant() tenantId: string) {
    return this.brandingService.getBranding(tenantId);
  }

  /**
   * Update branding
   */
  @Put('branding')
  @ApiOperation({ summary: 'Update branding' })
  @ApiResponse({ status: 200, description: 'Branding updated' })
  async updateBranding(
    @CurrentTenant() tenantId: string,
    @Body() dto: UpdateBrandingDto,
  ) {
    return this.brandingService.updateBranding(tenantId, dto);
  }

  /**
   * Upload logo
   */
  @Post('branding/logo')
  @ApiOperation({ summary: 'Upload logo' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file'))
  @ApiResponse({ status: 200, description: 'Logo uploaded' })
  async uploadLogo(
    @CurrentTenant() tenantId: string,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 5 * 1024 * 1024 }), // 5MB
          new FileTypeValidator({ fileType: /(jpg|jpeg|png|svg|webp)$/ }),
        ],
      }),
    )
    file: Express.Multer.File,
    @Body() dto: UploadLogoDto,
  ) {
    return this.brandingService.uploadLogo(
      tenantId,
      file,
      dto.type,
      dto.altText,
      dto.position || LogoPosition.LEFT,
    );
  }

  /**
   * Delete logo
   */
  @Delete('branding/logo/:logoId')
  @ApiOperation({ summary: 'Delete logo' })
  @ApiParam({ name: 'logoId', type: 'string' })
  @ApiResponse({ status: 200, description: 'Logo deleted' })
  async deleteLogo(
    @CurrentTenant() tenantId: string,
    @Param('logoId') logoId: string,
  ) {
    return this.brandingService.deleteLogo(tenantId, logoId);
  }

  /**
   * Upload favicon
   */
  @Post('branding/favicon')
  @ApiOperation({ summary: 'Upload favicon' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file'))
  @ApiResponse({ status: 200, description: 'Favicon uploaded' })
  async uploadFavicon(
    @CurrentTenant() tenantId: string,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 1 * 1024 * 1024 }), // 1MB
          new FileTypeValidator({ fileType: /(jpg|jpeg|png|svg|ico|webp)$/ }),
        ],
      }),
    )
    file: Express.Multer.File,
  ) {
    return this.brandingService.updateFavicon(tenantId, file, 'Favicon');
  }

  /**
   * Update custom CSS
   */
  @Put('branding/css')
  @ApiOperation({ summary: 'Update custom CSS' })
  @ApiResponse({ status: 200, description: 'CSS updated' })
  async updateCustomCSS(
    @CurrentTenant() tenantId: string,
    @Body() dto: UpdateCustomCSSDto,
  ) {
    return this.brandingService.updateCustomCSS(tenantId, dto.css);
  }

  /**
   * Update fonts
   */
  @Put('branding/fonts')
  @ApiOperation({ summary: 'Update fonts' })
  @ApiResponse({ status: 200, description: 'Fonts updated' })
  async updateFonts(
    @CurrentTenant() tenantId: string,
    @Body() dto: UpdateFontsDto,
  ) {
    return this.brandingService.updateFonts(tenantId, dto.fonts);
  }

  /**
   * Generate color palette
   */
  @Post('branding/colors/generate')
  @ApiOperation({ summary: 'Generate color palette' })
  @ApiResponse({ status: 200, description: 'Color palette generated' })
  async generateColorPalette(
    @Body() dto: GenerateColorPaletteDto,
  ) {
    return this.brandingService.generateColorPalette(dto.baseColor);
  }

  /**
   * Validate color contrast
   */
  @Post('branding/colors/validate-contrast')
  @ApiOperation({ summary: 'Validate color contrast' })
  @ApiResponse({ status: 200, description: 'Contrast validated' })
  async validateColorContrast(
    @Body() dto: ValidateColorContrastDto,
  ) {
    return this.brandingService.validateColorContrast(dto.foreground, dto.background);
  }

  // ============================================================================
  // Domain Management Endpoints
  // ============================================================================

  /**
   * Get all custom domains
   */
  @Get('domains')
  @ApiOperation({ summary: 'Get all custom domains' })
  @ApiResponse({ status: 200, description: 'Domains retrieved' })
  async getAllDomains(@CurrentTenant() tenantId: string) {
    return this.domainService.getAllDomains(tenantId);
  }

  /**
   * Get domain by ID
   */
  @Get('domains/:domainId')
  @ApiOperation({ summary: 'Get domain by ID' })
  @ApiParam({ name: 'domainId', type: 'string' })
  @ApiResponse({ status: 200, description: 'Domain retrieved' })
  async getDomain(
    @CurrentTenant() tenantId: string,
    @Param('domainId') domainId: string,
  ) {
    return this.domainService.getDomainById(tenantId, domainId);
  }

  /**
   * Add custom domain
   */
  @Post('domains')
  @ApiOperation({ summary: 'Add custom domain' })
  @ApiResponse({ status: 200, description: 'Domain added' })
  async addDomain(
    @CurrentTenant() tenantId: string,
    @Body() dto: CreateDomainDto,
  ) {
    return this.domainService.addCustomDomain(
      tenantId,
      dto.domain,
      dto.subdomain,
      dto.isPrimary,
      dto.verificationMethod,
    );
  }

  /**
   * Delete domain
   */
  @Delete('domains/:domainId')
  @ApiOperation({ summary: 'Delete custom domain' })
  @ApiParam({ name: 'domainId', type: 'string' })
  @ApiResponse({ status: 200, description: 'Domain deleted' })
  async deleteDomain(
    @CurrentTenant() tenantId: string,
    @Param('domainId') domainId: string,
  ) {
    return this.domainService.removeCustomDomain(tenantId, domainId);
  }

  /**
   * Verify domain
   */
  @Post('domains/:domainId/verify')
  @ApiOperation({ summary: 'Verify domain ownership' })
  @ApiParam({ name: 'domainId', type: 'string' })
  @ApiResponse({ status: 200, description: 'Domain verified' })
  async verifyDomain(
    @CurrentTenant() tenantId: string,
    @Param('domainId') domainId: string,
  ) {
    return this.domainService.verifyDomain(tenantId, domainId);
  }

  /**
   * Set primary domain
   */
  @Post('domains/:domainId/set-primary')
  @ApiOperation({ summary: 'Set primary domain' })
  @ApiParam({ name: 'domainId', type: 'string' })
  @ApiResponse({ status: 200, description: 'Primary domain set' })
  async setPrimaryDomain(
    @CurrentTenant() tenantId: string,
    @Param('domainId') domainId: string,
  ) {
    return this.domainService.setPrimaryDomain(tenantId, domainId);
  }

  /**
   * Check domain health
   */
  @Get('domains/:domainId/health')
  @ApiOperation({ summary: 'Check domain health' })
  @ApiParam({ name: 'domainId', type: 'string' })
  @ApiResponse({ status: 200, description: 'Domain health checked' })
  async checkDomainHealth(
    @CurrentTenant() tenantId: string,
    @Param('domainId') domainId: string,
  ) {
    return this.domainService.checkDomainHealth(tenantId, domainId);
  }

  /**
   * Get DNS configuration
   */
  @Get('domains/:domainId/dns')
  @ApiOperation({ summary: 'Get DNS configuration' })
  @ApiParam({ name: 'domainId', type: 'string' })
  @ApiResponse({ status: 200, description: 'DNS config retrieved' })
  async getDNSConfig(
    @CurrentTenant() tenantId: string,
    @Param('domainId') domainId: string,
  ) {
    const domain = await this.domainService.getDomainById(tenantId, domainId);
    return this.domainService.getDNSConfiguration(domain);
  }

  // ============================================================================
  // Email Template Endpoints
  // ============================================================================

  /**
   * Get all email templates
   */
  @Get('email-templates')
  @ApiOperation({ summary: 'Get all email templates' })
  @ApiResponse({ status: 200, description: 'Templates retrieved' })
  async getAllEmailTemplates(@CurrentTenant() tenantId: string) {
    return this.emailTemplateService.getAllTemplates(tenantId);
  }

  /**
   * Get email template by type
   */
  @Get('email-templates/:type')
  @ApiOperation({ summary: 'Get email template by type' })
  @ApiParam({ name: 'type', enum: EmailTemplateType })
  @ApiResponse({ status: 200, description: 'Template retrieved' })
  async getEmailTemplate(
    @CurrentTenant() tenantId: string,
    @Param('type') type: EmailTemplateType,
  ) {
    return this.emailTemplateService.getTemplateByType(tenantId, type);
  }

  /**
   * Create email template
   */
  @Post('email-templates')
  @ApiOperation({ summary: 'Create email template' })
  @ApiResponse({ status: 200, description: 'Template created' })
  async createEmailTemplate(
    @CurrentTenant() tenantId: string,
    @Body() dto: CreateEmailTemplateDto,
  ) {
    return this.emailTemplateService.createTemplate(tenantId, dto.type, dto);
  }

  /**
   * Update email template
   */
  @Put('email-templates/:templateId')
  @ApiOperation({ summary: 'Update email template' })
  @ApiParam({ name: 'templateId', type: 'string' })
  @ApiResponse({ status: 200, description: 'Template updated' })
  async updateEmailTemplate(
    @CurrentTenant() tenantId: string,
    @Param('templateId') templateId: string,
    @Body() dto: UpdateEmailTemplateDto,
  ) {
    return this.emailTemplateService.updateTemplate(tenantId, templateId, dto);
  }

  /**
   * Delete email template
   */
  @Delete('email-templates/:templateId')
  @ApiOperation({ summary: 'Delete email template' })
  @ApiParam({ name: 'templateId', type: 'string' })
  @ApiResponse({ status: 200, description: 'Template deleted' })
  async deleteEmailTemplate(
    @CurrentTenant() tenantId: string,
    @Param('templateId') templateId: string,
  ) {
    return this.emailTemplateService.deleteTemplate(tenantId, templateId);
  }

  /**
   * Preview email template
   */
  @Post('email-templates/:templateId/preview')
  @ApiOperation({ summary: 'Preview email template' })
  @ApiParam({ name: 'templateId', type: 'string' })
  @ApiResponse({ status: 200, description: 'Preview generated' })
  async previewEmailTemplate(
    @CurrentTenant() tenantId: string,
    @Param('templateId') templateId: string,
    @Body() dto: PreviewEmailTemplateDto,
  ) {
    return this.emailTemplateService.previewTemplate(tenantId, templateId, dto.variables);
  }

  /**
   * Send test email
   */
  @Post('email-templates/:templateId/test')
  @ApiOperation({ summary: 'Send test email' })
  @ApiParam({ name: 'templateId', type: 'string' })
  @ApiResponse({ status: 200, description: 'Test email sent' })
  async sendTestEmail(
    @CurrentTenant() tenantId: string,
    @Param('templateId') templateId: string,
    @Body() dto: SendTestEmailDto,
  ) {
    return this.emailTemplateService.sendTestEmail(
      tenantId,
      templateId,
      dto.recipientEmail,
      dto.variables,
    );
  }

  /**
   * Get template variables
   */
  @Get('email-templates/:type/variables')
  @ApiOperation({ summary: 'Get template variables' })
  @ApiParam({ name: 'type', enum: EmailTemplateType })
  @ApiResponse({ status: 200, description: 'Variables retrieved' })
  async getTemplateVariables(
    @CurrentTenant() tenantId: string,
    @Param('type') type: EmailTemplateType,
  ) {
    return this.emailTemplateService.getTemplateVariables(tenantId, type);
  }

  // ============================================================================
  // Landing Page Endpoints
  // ============================================================================

  /**
   * Get all landing pages
   */
  @Get('landing-pages')
  @ApiOperation({ summary: 'Get all landing pages' })
  @ApiResponse({ status: 200, description: 'Landing pages retrieved' })
  async getAllLandingPages(@CurrentTenant() tenantId: string) {
    return this.landingPageService.getAllPages(tenantId);
  }

  /**
   * Get landing page by ID
   */
  @Get('landing-pages/:pageId')
  @ApiOperation({ summary: 'Get landing page by ID' })
  @ApiParam({ name: 'pageId', type: 'string' })
  @ApiResponse({ status: 200, description: 'Landing page retrieved' })
  async getLandingPage(
    @CurrentTenant() tenantId: string,
    @Param('pageId') pageId: string,
  ) {
    return this.landingPageService.getPageById(tenantId, pageId);
  }

  /**
   * Create landing page
   */
  @Post('landing-pages')
  @ApiOperation({ summary: 'Create landing page' })
  @ApiResponse({ status: 200, description: 'Landing page created' })
  async createLandingPage(
    @CurrentTenant() tenantId: string,
    @Body() dto: CreateLandingPageDto,
  ) {
    return this.landingPageService.createPage(tenantId, dto);
  }

  /**
   * Update landing page
   */
  @Put('landing-pages/:pageId')
  @ApiOperation({ summary: 'Update landing page' })
  @ApiParam({ name: 'pageId', type: 'string' })
  @ApiResponse({ status: 200, description: 'Landing page updated' })
  async updateLandingPage(
    @CurrentTenant() tenantId: string,
    @Param('pageId') pageId: string,
    @Body() dto: UpdateLandingPageDto,
  ) {
    return this.landingPageService.updatePage(tenantId, pageId, dto);
  }

  /**
   * Delete landing page
   */
  @Delete('landing-pages/:pageId')
  @ApiOperation({ summary: 'Delete landing page' })
  @ApiParam({ name: 'pageId', type: 'string' })
  @ApiResponse({ status: 200, description: 'Landing page deleted' })
  async deleteLandingPage(
    @CurrentTenant() tenantId: string,
    @Param('pageId') pageId: string,
  ) {
    return this.landingPageService.deletePage(tenantId, pageId);
  }

  /**
   * Publish landing page
   */
  @Post('landing-pages/:pageId/publish')
  @ApiOperation({ summary: 'Publish landing page' })
  @ApiParam({ name: 'pageId', type: 'string' })
  @ApiResponse({ status: 200, description: 'Landing page published' })
  async publishLandingPage(
    @CurrentTenant() tenantId: string,
    @Param('pageId') pageId: string,
    @Body() dto: PublishLandingPageDto,
  ) {
    return this.landingPageService.publishPage(tenantId, pageId, dto.publish);
  }

  /**
   * Duplicate landing page
   */
  @Post('landing-pages/:pageId/duplicate')
  @ApiOperation({ summary: 'Duplicate landing page' })
  @ApiParam({ name: 'pageId', type: 'string' })
  @ApiResponse({ status: 200, description: 'Landing page duplicated' })
  async duplicateLandingPage(
    @CurrentTenant() tenantId: string,
    @Param('pageId') pageId: string,
  ) {
    return this.landingPageService.duplicatePage(tenantId, pageId);
  }

  /**
   * Get landing page analytics
   */
  @Get('landing-pages/:pageId/analytics')
  @ApiOperation({ summary: 'Get landing page analytics' })
  @ApiParam({ name: 'pageId', type: 'string' })
  @ApiResponse({ status: 200, description: 'Analytics retrieved' })
  async getPageAnalytics(
    @CurrentTenant() tenantId: string,
    @Param('pageId') pageId: string,
  ) {
    return this.landingPageService.getPageAnalytics(tenantId, pageId);
  }

  /**
   * Get section templates
   */
  @Get('section-templates')
  @ApiOperation({ summary: 'Get section templates' })
  @ApiResponse({ status: 200, description: 'Section templates retrieved' })
  async getSectionTemplates() {
    return this.landingPageService.getSectionTemplates();
  }
}
