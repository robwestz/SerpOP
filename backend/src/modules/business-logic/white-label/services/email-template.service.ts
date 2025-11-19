import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  Inject,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import * as Handlebars from 'handlebars';
import {
  EmailTemplate,
  EmailTemplateType,
  EmailBlock,
  EmailVariable,
} from '../../white-label/entities/email-template.entity';

/**
 * Email Template Service
 * Manages email templates, variables, rendering, and test sending
 */
@Injectable()
export class EmailTemplateService {
  private readonly logger = new Logger(EmailTemplateService.name);
  private readonly CACHE_PREFIX = 'email_template';
  private readonly CACHE_TTL = 3600; // 1 hour

  constructor(
    @InjectRepository(EmailTemplate)
    private templateRepository: Repository<EmailTemplate>,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) {}

  /**
   * Get all email templates for tenant
   */
  async getAllTemplates(tenantId: string) {
    return this.templateRepository.find({
      where: { tenantId },
      order: { type: 'ASC' },
    });
  }

  /**
   * Get template by type
   */
  async getTemplateByType(tenantId: string, type: EmailTemplateType) {
    const cacheKey = `${this.CACHE_PREFIX}:${tenantId}:${type}`;
    const cached = await this.cacheManager.get<EmailTemplate>(cacheKey);

    if (cached) {
      return cached;
    }

    const template = await this.templateRepository.findOne({
      where: { tenantId, type },
    });

    if (!template) {
      // Return default template
      return this.getDefaultTemplate(type);
    }

    await this.cacheManager.set(cacheKey, template, this.CACHE_TTL);
    return template;
  }

  /**
   * Create custom email template
   */
  async createTemplate(
    tenantId: string,
    type: EmailTemplateType,
    data: {
      name: string;
      description?: string;
      subject: string;
      preheader?: string;
      fromName: string;
      fromEmail: string;
      replyTo?: string;
      blocks: EmailBlock[];
      variables?: EmailVariable[];
    },
  ) {
    this.logger.log(`Creating email template ${type} for tenant ${tenantId}`);

    // Check if template already exists
    const existing = await this.templateRepository.findOne({
      where: { tenantId, type },
    });

    if (existing && type !== EmailTemplateType.CUSTOM) {
      throw new BadRequestException(`Template for type ${type} already exists`);
    }

    // Validate blocks
    this.validateBlocks(data.blocks);

    // Compile HTML from blocks
    const html = this.compileBlocksToHtml(data.blocks);

    const template = this.templateRepository.create({
      tenantId,
      type,
      name: data.name,
      description: data.description,
      subject: data.subject,
      preheader: data.preheader,
      fromName: data.fromName,
      fromEmail: data.fromEmail,
      replyTo: data.replyTo,
      blocks: data.blocks,
      html,
      variables: data.variables || this.getDefaultVariables(type),
      version: 1,
      isDefault: false,
    });

    const saved = await this.templateRepository.save(template);
    await this.invalidateCache(tenantId, type);

    return { template: saved };
  }

  /**
   * Update email template
   */
  async updateTemplate(
    tenantId: string,
    templateId: string,
    updates: {
      name?: string;
      subject?: string;
      preheader?: string;
      blocks?: EmailBlock[];
      html?: string;
      variables?: EmailVariable[];
    },
  ) {
    this.logger.log(`Updating email template ${templateId} for tenant ${tenantId}`);

    const template = await this.templateRepository.findOne({
      where: { id: templateId, tenantId },
    });

    if (!template) {
      throw new NotFoundException('Template not found');
    }

    // Update fields
    if (updates.name) template.name = updates.name;
    if (updates.subject) template.subject = updates.subject;
    if (updates.preheader) template.preheader = updates.preheader;

    if (updates.blocks) {
      this.validateBlocks(updates.blocks);
      template.blocks = updates.blocks;
      // Auto-compile HTML from blocks
      template.html = this.compileBlocksToHtml(updates.blocks);
    }

    if (updates.html) {
      this.validateHTML(updates.html);
      template.html = updates.html;
    }

    if (updates.variables) {
      template.variables = updates.variables;
    }

    // Increment version
    template.version = (template.version || 1) + 1;

    const saved = await this.templateRepository.save(template);
    await this.invalidateCache(tenantId, template.type);

    return { template: saved, version: saved.version };
  }

  /**
   * Delete custom template
   */
  async deleteTemplate(tenantId: string, templateId: string) {
    const template = await this.templateRepository.findOne({
      where: { id: templateId, tenantId },
    });

    if (!template) {
      throw new NotFoundException('Template not found');
    }

    if (template.isDefault) {
      throw new BadRequestException('Cannot delete default templates');
    }

    await this.templateRepository.remove(template);
    await this.invalidateCache(tenantId, template.type);

    return { success: true };
  }

  /**
   * Preview email template with variables
   */
  async previewTemplate(
    tenantId: string,
    templateId: string,
    variables: Record<string, any>,
  ) {
    const template = await this.templateRepository.findOne({
      where: { id: templateId, tenantId },
    });

    if (!template) {
      throw new NotFoundException('Template not found');
    }

    return this.renderTemplate(template, variables);
  }

  /**
   * Render template with variables
   */
  async renderTemplate(
    template: EmailTemplate,
    variables: Record<string, any>,
  ) {
    try {
      const subjectTemplate = Handlebars.compile(template.subject);
      const subject = subjectTemplate(variables);

      let html = template.html || this.compileBlocksToHtml(template.blocks);
      const htmlTemplate = Handlebars.compile(html);
      const renderedHtml = htmlTemplate(variables);

      // Generate plain text version from blocks
      const text = this.generatePlainText(template.blocks, variables);

      return {
        html: renderedHtml,
        text,
        subject,
      };
    } catch (error) {
      this.logger.error(`Template rendering failed: ${error.message}`);
      throw new BadRequestException(`Template rendering failed: ${error.message}`);
    }
  }

  /**
   * Send test email
   */
  async sendTestEmail(
    tenantId: string,
    templateId: string,
    recipientEmail: string,
    variables: Record<string, any>,
  ) {
    this.logger.log(`Sending test email from template ${templateId} to ${recipientEmail}`);

    const template = await this.templateRepository.findOne({
      where: { id: templateId, tenantId },
    });

    if (!template) {
      throw new NotFoundException('Template not found');
    }

    // Validate email
    this.validateEmail(recipientEmail);

    // Render template
    const rendered = await this.renderTemplate(template, variables);

    // In production, integrate with actual email service (SendGrid, Mailgun, etc.)
    // For now, simulate sending
    const messageId = `test_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    this.logger.log(`Test email sent with message ID: ${messageId}`);

    return {
      sent: true,
      messageId,
      preview: {
        subject: rendered.subject,
        htmlPreview: rendered.html.substring(0, 200),
      },
    };
  }

  /**
   * Get template variables
   */
  async getTemplateVariables(
    tenantId: string,
    type: EmailTemplateType,
  ): Promise<EmailVariable[]> {
    const template = await this.getTemplateByType(tenantId, type);
    return template.variables || this.getDefaultVariables(type);
  }

  // Private helper methods

  private validateBlocks(blocks: EmailBlock[]) {
    if (!blocks || blocks.length === 0) {
      throw new BadRequestException('At least one block is required');
    }

    if (blocks.length > 50) {
      throw new BadRequestException('Maximum 50 blocks allowed');
    }

    blocks.forEach((block, index) => {
      if (!block.type || !block.content) {
        throw new BadRequestException(`Block ${index} missing required fields`);
      }

      if (block.content.length > 10000) {
        throw new BadRequestException(`Block ${index} content exceeds 10KB limit`);
      }
    });
  }

  private validateHTML(html: string) {
    if (html.length > 100000) {
      throw new BadRequestException('HTML exceeds 100KB limit');
    }

    // Check for script tags
    if (/<script|javascript:/i.test(html)) {
      throw new BadRequestException('HTML cannot contain script tags');
    }
  }

  private validateEmail(email: string) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      throw new BadRequestException('Invalid email address');
    }
  }

  private compileBlocksToHtml(blocks: EmailBlock[]): string {
    const sortedBlocks = [...blocks].sort((a, b) => a.order - b.order);

    return sortedBlocks
      .map((block) => {
        switch (block.type) {
          case 'header':
            return `<h1 style="${this.stylesToString(block.styles)}">${block.content}</h1>`;
          case 'text':
            return `<p style="${this.stylesToString(block.styles)}">${block.content}</p>`;
          case 'button':
            return `<a href="#" style="display: inline-block; padding: 12px 24px; background: #3b82f6; color: white; text-decoration: none; ${this.stylesToString(block.styles)}">${block.content}</a>`;
          case 'image':
            return `<img src="${block.content}" alt="Image" style="${this.stylesToString(block.styles)}" />`;
          case 'divider':
            return `<hr style="border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;" />`;
          case 'footer':
            return `<footer style="color: #6b7280; font-size: 12px; ${this.stylesToString(block.styles)}">${block.content}</footer>`;
          case 'social':
            return `<div style="text-align: center; ${this.stylesToString(block.styles)}">${block.content}</div>`;
          default:
            return `<div style="${this.stylesToString(block.styles)}">${block.content}</div>`;
        }
      })
      .join('\n');
  }

  private stylesToString(styles?: Record<string, any>): string {
    if (!styles) return '';
    return Object.entries(styles)
      .map(([key, value]) => `${key}: ${value}`)
      .join('; ');
  }

  private generatePlainText(blocks: EmailBlock[], variables: Record<string, any>): string {
    const sortedBlocks = [...blocks].sort((a, b) => a.order - b.order);

    return sortedBlocks
      .map((block) => {
        try {
          const template = Handlebars.compile(block.content);
          return template(variables);
        } catch {
          return block.content;
        }
      })
      .join('\n\n');
  }

  private getDefaultTemplate(type: EmailTemplateType): EmailTemplate {
    const baseTemplate: Partial<EmailTemplate> = {
      id: `default_${type}`,
      tenantId: 'system',
      type,
      name: type,
      subject: this.getDefaultSubject(type),
      fromName: 'App Team',
      fromEmail: 'noreply@app.com',
      blocks: [
        {
          id: '1',
          type: 'header',
          content: this.getDefaultHeaderText(type),
          order: 1,
        },
        {
          id: '2',
          type: 'text',
          content: this.getDefaultBodyText(type),
          order: 2,
        },
      ],
      variables: this.getDefaultVariables(type),
      version: 1,
      isDefault: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    return baseTemplate as EmailTemplate;
  }

  private getDefaultSubject(type: EmailTemplateType): string {
    const subjects: Record<EmailTemplateType, string> = {
      [EmailTemplateType.WELCOME]: 'Welcome to {{appName}}!',
      [EmailTemplateType.PASSWORD_RESET]: 'Reset Your Password',
      [EmailTemplateType.EMAIL_VERIFICATION]: 'Verify Your Email',
      [EmailTemplateType.INVOICE]: 'Invoice #{{invoiceNumber}}',
      [EmailTemplateType.PAYMENT_RECEIVED]: 'Payment Received',
      [EmailTemplateType.PAYMENT_FAILED]: 'Payment Failed',
      [EmailTemplateType.SUBSCRIPTION_CREATED]: 'Subscription Confirmed',
      [EmailTemplateType.SUBSCRIPTION_RENEWED]: 'Subscription Renewed',
      [EmailTemplateType.SUBSCRIPTION_CANCELED]: 'Subscription Canceled',
      [EmailTemplateType.REPORT_READY]: 'Your Report is Ready',
      [EmailTemplateType.ALERT]: 'Important Alert',
      [EmailTemplateType.CUSTOM]: 'Custom Template',
    };

    return subjects[type] || 'Notification';
  }

  private getDefaultHeaderText(type: EmailTemplateType): string {
    const headers: Record<EmailTemplateType, string> = {
      [EmailTemplateType.WELCOME]: 'Welcome aboard!',
      [EmailTemplateType.PASSWORD_RESET]: 'Reset Your Password',
      [EmailTemplateType.EMAIL_VERIFICATION]: 'Verify Your Email Address',
      [EmailTemplateType.INVOICE]: 'Invoice Details',
      [EmailTemplateType.PAYMENT_RECEIVED]: 'Thank You!',
      [EmailTemplateType.PAYMENT_FAILED]: 'Payment Issue',
      [EmailTemplateType.SUBSCRIPTION_CREATED]: 'Welcome!',
      [EmailTemplateType.SUBSCRIPTION_RENEWED]: 'Subscription Active',
      [EmailTemplateType.SUBSCRIPTION_CANCELED]: 'Subscription Ended',
      [EmailTemplateType.REPORT_READY]: 'Your Report',
      [EmailTemplateType.ALERT]: 'Alert',
      [EmailTemplateType.CUSTOM]: 'Notification',
    };

    return headers[type] || 'Notification';
  }

  private getDefaultBodyText(type: EmailTemplateType): string {
    return 'This is a template email. Customize this content in the template editor.';
  }

  private getDefaultVariables(type: EmailTemplateType): EmailVariable[] {
    const baseVariables: EmailVariable[] = [
      {
        key: 'appName',
        label: 'App Name',
        description: 'The name of the application',
        example: 'My App',
        required: true,
      },
      {
        key: 'recipientName',
        label: 'Recipient Name',
        description: "The recipient's name",
        example: 'John Doe',
        required: true,
      },
      {
        key: 'recipientEmail',
        label: 'Recipient Email',
        description: "The recipient's email address",
        example: 'john@example.com',
        required: true,
      },
    ];

    const typeSpecificVariables: Record<EmailTemplateType, EmailVariable[]> = {
      [EmailTemplateType.WELCOME]: [
        ...baseVariables,
        {
          key: 'loginUrl',
          label: 'Login URL',
          description: 'URL to login page',
          example: 'https://app.com/login',
          required: true,
        },
      ],
      [EmailTemplateType.PASSWORD_RESET]: [
        ...baseVariables,
        {
          key: 'resetLink',
          label: 'Reset Link',
          description: 'Password reset link',
          example: 'https://app.com/reset?token=abc',
          required: true,
        },
      ],
      [EmailTemplateType.INVOICE]: [
        ...baseVariables,
        {
          key: 'invoiceNumber',
          label: 'Invoice Number',
          description: 'Invoice number',
          example: 'INV-2024-001',
          required: true,
        },
        {
          key: 'amount',
          label: 'Amount',
          description: 'Invoice amount',
          example: '$99.99',
          required: true,
        },
      ],
      [EmailTemplateType.PASSWORD_RESET]: baseVariables,
      [EmailTemplateType.EMAIL_VERIFICATION]: baseVariables,
      [EmailTemplateType.PAYMENT_RECEIVED]: baseVariables,
      [EmailTemplateType.PAYMENT_FAILED]: baseVariables,
      [EmailTemplateType.SUBSCRIPTION_CREATED]: baseVariables,
      [EmailTemplateType.SUBSCRIPTION_RENEWED]: baseVariables,
      [EmailTemplateType.SUBSCRIPTION_CANCELED]: baseVariables,
      [EmailTemplateType.REPORT_READY]: baseVariables,
      [EmailTemplateType.ALERT]: baseVariables,
      [EmailTemplateType.CUSTOM]: baseVariables,
    };

    return typeSpecificVariables[type] || baseVariables;
  }

  private async invalidateCache(tenantId: string, type: EmailTemplateType) {
    await this.cacheManager.del(`${this.CACHE_PREFIX}:${tenantId}:${type}`);
  }
}
