import { Job } from 'bullmq';
import nodemailer, { Transporter } from 'nodemailer';
import { Logger } from '../../utils/logger';
import { QueueManager, QueueName } from '../queue/QueueManager';

export interface EmailTemplate {
  id: string;
  name: string;
  subject: string;
  html: string;
  text: string;
  variables: string[];
}

export interface EmailJob {
  to: string | string[];
  cc?: string | string[];
  bcc?: string | string[];
  subject: string;
  html?: string;
  text?: string;
  template?: string;
  templateVars?: Record<string, any>;
  attachments?: Array<{
    filename: string;
    content?: string | Buffer;
    path?: string;
    contentType?: string;
  }>;
  priority?: 'high' | 'normal' | 'low';
  sendAt?: Date;
  metadata?: Record<string, any>;
}

export interface BulkEmailJob {
  recipients: Array<{
    to: string;
    templateVars?: Record<string, any>;
  }>;
  template: string;
  subject: string;
  batchSize?: number;
  delayBetweenBatches?: number;
}

export class EmailWorker {
  private static instance: EmailWorker;
  private transporter: Transporter;
  private logger: Logger;
  private templates: Map<string, EmailTemplate> = new Map();
  private queueManager: QueueManager;
  private isInitialized = false;

  private constructor(queueManager: QueueManager) {
    this.queueManager = queueManager;
    this.logger = new Logger('EmailWorker');
    this.initializeTemplates();
  }

  public static getInstance(queueManager?: QueueManager): EmailWorker {
    if (!EmailWorker.instance) {
      if (!queueManager) {
        throw new Error('QueueManager required on first initialization');
      }
      EmailWorker.instance = new EmailWorker(queueManager);
    }
    return EmailWorker.instance;
  }

  public async initialize(config: {
    host: string;
    port: number;
    secure: boolean;
    auth: {
      user: string;
      pass: string;
    };
  }): Promise<void> {
    this.transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      auth: config.auth,
    });

    // Verify connection
    await this.transporter.verify();
    this.logger.info('Email transporter initialized and verified');

    // Register worker
    this.queueManager.registerWorker(
      QueueName.EMAIL,
      this.processEmailJob.bind(this),
      { concurrency: 5 } // Process 5 emails concurrently
    );

    this.isInitialized = true;
    this.logger.info('Email worker registered');
  }

  private initializeTemplates(): void {
    // Welcome email
    this.addTemplate({
      id: 'welcome',
      name: 'Welcome Email',
      subject: 'Welcome to SEO Intelligence Platform!',
      html: `
        <html>
          <body>
            <h1>Welcome {{name}}!</h1>
            <p>Thank you for joining SEO Intelligence Platform.</p>
            <p>Your account has been created successfully.</p>
            <a href="{{loginUrl}}">Login to your account</a>
          </body>
        </html>
      `,
      text: `Welcome {{name}}! Thank you for joining SEO Intelligence Platform.`,
      variables: ['name', 'loginUrl'],
    });

    // Password reset
    this.addTemplate({
      id: 'password-reset',
      name: 'Password Reset',
      subject: 'Reset Your Password',
      html: `
        <html>
          <body>
            <h1>Password Reset Request</h1>
            <p>Hello {{name}},</p>
            <p>We received a request to reset your password.</p>
            <a href="{{resetUrl}}">Reset Password</a>
            <p>This link expires in {{expiryHours}} hours.</p>
            <p>If you didn't request this, please ignore this email.</p>
          </body>
        </html>
      `,
      text: `Password reset requested for {{name}}. Link: {{resetUrl}}`,
      variables: ['name', 'resetUrl', 'expiryHours'],
    });

    // Weekly report
    this.addTemplate({
      id: 'weekly-report',
      name: 'Weekly SEO Report',
      subject: 'Your Weekly SEO Report - {{projectName}}',
      html: `
        <html>
          <body>
            <h1>Weekly SEO Report</h1>
            <h2>{{projectName}}</h2>
            <p>Period: {{startDate}} - {{endDate}}</p>

            <h3>Summary</h3>
            <ul>
              <li>Total Keywords: {{totalKeywords}}</li>
              <li>Avg Position: {{avgPosition}}</li>
              <li>Organic Traffic: {{organicTraffic}}</li>
              <li>Position Changes: {{positionChanges}}</li>
            </ul>

            <a href="{{reportUrl}}">View Full Report</a>
          </body>
        </html>
      `,
      text: `Weekly SEO Report for {{projectName}}`,
      variables: ['projectName', 'startDate', 'endDate', 'totalKeywords', 'avgPosition', 'organicTraffic', 'positionChanges', 'reportUrl'],
    });

    // Ranking alert
    this.addTemplate({
      id: 'ranking-alert',
      name: 'Ranking Alert',
      subject: '⚠️ Ranking Alert: {{keyword}}',
      html: `
        <html>
          <body>
            <h1>Ranking Alert</h1>
            <p>Keyword: <strong>{{keyword}}</strong></p>
            <p>Previous Position: {{oldPosition}}</p>
            <p>New Position: {{newPosition}}</p>
            <p>Change: {{change}}</p>
            <p>Project: {{projectName}}</p>
            <a href="{{dashboardUrl}}">View in Dashboard</a>
          </body>
        </html>
      `,
      text: `Ranking Alert: {{keyword}} moved from position {{oldPosition}} to {{newPosition}}`,
      variables: ['keyword', 'oldPosition', 'newPosition', 'change', 'projectName', 'dashboardUrl'],
    });

    // Backlink alert
    this.addTemplate({
      id: 'backlink-alert',
      name: 'Backlink Alert',
      subject: 'New Backlink Detected - {{domain}}',
      html: `
        <html>
          <body>
            <h1>New Backlink Detected</h1>
            <p>A new backlink to your site has been detected:</p>
            <ul>
              <li>From: {{sourceUrl}}</li>
              <li>To: {{targetUrl}}</li>
              <li>Anchor Text: {{anchorText}}</li>
              <li>Domain Authority: {{domainAuthority}}</li>
              <li>Type: {{linkType}}</li>
            </ul>
            <a href="{{backlinkUrl}}">View Backlink Details</a>
          </body>
        </html>
      `,
      text: `New backlink from {{sourceUrl}} to {{targetUrl}}`,
      variables: ['sourceUrl', 'targetUrl', 'anchorText', 'domainAuthority', 'linkType', 'backlinkUrl', 'domain'],
    });

    // Sync completed
    this.addTemplate({
      id: 'sync-completed',
      name: 'Data Sync Completed',
      subject: 'Data Sync Completed - {{integration}}',
      html: `
        <html>
          <body>
            <h1>Data Sync Completed</h1>
            <p>Integration: {{integration}}</p>
            <p>Records Synced: {{recordCount}}</p>
            <p>Duration: {{duration}}</p>
            <p>Status: {{status}}</p>
            <a href="{{dashboardUrl}}">View Dashboard</a>
          </body>
        </html>
      `,
      text: `Sync completed for {{integration}}: {{recordCount}} records`,
      variables: ['integration', 'recordCount', 'duration', 'status', 'dashboardUrl'],
    });

    this.logger.info(`Initialized ${this.templates.size} email templates`);
  }

  public addTemplate(template: EmailTemplate): void {
    this.templates.set(template.id, template);
    this.logger.info(`Added email template: ${template.name}`);
  }

  private async processEmailJob(job: Job<EmailJob>): Promise<void> {
    if (!this.isInitialized) {
      throw new Error('EmailWorker not initialized. Call initialize() first.');
    }

    const emailData = job.data;
    this.logger.info(`Processing email job ${job.id}`, {
      to: emailData.to,
      template: emailData.template,
    });

    // Check if scheduled for future
    if (emailData.sendAt && new Date(emailData.sendAt) > new Date()) {
      const delay = new Date(emailData.sendAt).getTime() - Date.now();
      await job.updateData({ ...emailData, processed: true });
      throw new Error(`Email scheduled for future, requeuing with delay ${delay}ms`);
    }

    let html = emailData.html;
    let text = emailData.text;
    let subject = emailData.subject;

    // Process template if specified
    if (emailData.template) {
      const template = this.templates.get(emailData.template);
      if (!template) {
        throw new Error(`Template ${emailData.template} not found`);
      }

      html = this.renderTemplate(template.html, emailData.templateVars || {});
      text = this.renderTemplate(template.text, emailData.templateVars || {});
      subject = this.renderTemplate(template.subject, emailData.templateVars || {});
    }

    // Send email
    const info = await this.transporter.sendMail({
      from: process.env.EMAIL_FROM || 'noreply@seoplatform.com',
      to: Array.isArray(emailData.to) ? emailData.to.join(', ') : emailData.to,
      cc: emailData.cc,
      bcc: emailData.bcc,
      subject,
      html,
      text,
      attachments: emailData.attachments,
      priority: emailData.priority,
    });

    await job.updateProgress(100);

    this.logger.info(`Email sent successfully`, {
      jobId: job.id,
      messageId: info.messageId,
      to: emailData.to,
    });

    return info;
  }

  private renderTemplate(template: string, vars: Record<string, any>): string {
    let rendered = template;

    for (const [key, value] of Object.entries(vars)) {
      const regex = new RegExp(`{{${key}}}`, 'g');
      rendered = rendered.replace(regex, String(value));
    }

    return rendered;
  }

  public async sendEmail(emailData: EmailJob): Promise<Job> {
    if (!this.isInitialized) {
      throw new Error('EmailWorker not initialized. Call initialize() first.');
    }

    const priority = emailData.priority === 'high' ? 1 : emailData.priority === 'low' ? 5 : 3;

    const job = await this.queueManager.addJob(
      QueueName.EMAIL,
      'send-email',
      emailData,
      {
        priority,
        delay: emailData.sendAt ? new Date(emailData.sendAt).getTime() - Date.now() : undefined,
      }
    );

    this.logger.info(`Email job queued: ${job.id}`);
    return job;
  }

  public async sendBulkEmail(bulkData: BulkEmailJob): Promise<Job[]> {
    if (!this.isInitialized) {
      throw new Error('EmailWorker not initialized. Call initialize() first.');
    }

    const batchSize = bulkData.batchSize || 50;
    const delay = bulkData.delayBetweenBatches || 5000;

    const jobs: Job[] = [];
    let batchIndex = 0;

    for (let i = 0; i < bulkData.recipients.length; i += batchSize) {
      const batch = bulkData.recipients.slice(i, i + batchSize);
      const batchDelay = batchIndex * delay;

      const batchJobs = await this.queueManager.addBulkJobs(
        QueueName.EMAIL,
        batch.map((recipient) => ({
          name: 'send-email',
          data: {
            to: recipient.to,
            subject: bulkData.subject,
            template: bulkData.template,
            templateVars: recipient.templateVars,
            priority: 'normal',
          } as EmailJob,
          opts: {
            delay: batchDelay,
          },
        }))
      );

      jobs.push(...batchJobs);
      batchIndex++;
    }

    this.logger.info(`Bulk email jobs queued: ${jobs.length} emails in ${batchIndex} batches`);
    return jobs;
  }

  public getTemplate(id: string): EmailTemplate | undefined {
    return this.templates.get(id);
  }

  public getAllTemplates(): EmailTemplate[] {
    return Array.from(this.templates.values());
  }
}

export default EmailWorker;
