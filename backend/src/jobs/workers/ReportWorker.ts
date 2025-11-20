import { Job } from 'bullmq';
import { Logger } from '../../utils/logger';
import { QueueManager, QueueName, JobPriority } from '../queue/QueueManager';
import * as PDFDocument from 'pdfkit';
import * as ExcelJS from 'exceljs';
import { createWriteStream } from 'fs';
import { join } from 'path';

export interface ReportJob {
  projectId: string;
  tenantId: string;
  reportType: 'rankings' | 'keywords' | 'backlinks' | 'comprehensive' | 'competitor' | 'content';
  format: 'pdf' | 'excel' | 'csv' | 'json';
  dateRange: {
    startDate: Date;
    endDate: Date;
  };
  frequency?: 'daily' | 'weekly' | 'monthly';
  recipients?: string[]; // Email addresses to send to
  options?: {
    includeCharts?: boolean;
    includeRawData?: boolean;
    compareWithPrevious?: boolean;
    brandingEnabled?: boolean;
    customTemplate?: string;
  };
  metadata?: Record<string, any>;
}

export interface ReportResult {
  reportId: string;
  projectId: string;
  reportType: string;
  format: string;
  filePath: string;
  fileSize: number;
  pageCount?: number;
  recordCount: number;
  generationTime: number;
  startTime: Date;
  endTime: Date;
  emailsSent?: number;
}

export interface ReportData {
  project: {
    id: string;
    name: string;
    domain: string;
  };
  summary: {
    totalKeywords?: number;
    averagePosition?: number;
    totalBacklinks?: number;
    organicTraffic?: number;
    [key: string]: any;
  };
  rankings?: Array<{
    keyword: string;
    position: number;
    change: number;
    searchVolume: number;
    url: string;
  }>;
  keywords?: Array<{
    keyword: string;
    volume: number;
    difficulty: number;
    cpc: number;
    trend: string;
  }>;
  backlinks?: Array<{
    sourceUrl: string;
    targetUrl: string;
    anchorText: string;
    domainRating: number;
    isDofollow: boolean;
  }>;
  competitors?: Array<{
    domain: string;
    visibility: number;
    keywords: number;
    traffic: number;
  }>;
}

export class ReportWorker {
  private static instance: ReportWorker;
  private queueManager: QueueManager;
  private logger: Logger;
  private activeReports: Map<string, ReportJob> = new Map();
  private reportsDirectory: string;

  private constructor(queueManager: QueueManager) {
    this.queueManager = queueManager;
    this.logger = new Logger('ReportWorker');
    this.reportsDirectory = process.env.REPORTS_DIR || join(process.cwd(), 'reports');
    this.registerWorker();
  }

  public static getInstance(queueManager?: QueueManager): ReportWorker {
    if (!ReportWorker.instance) {
      if (!queueManager) {
        throw new Error('QueueManager required on first initialization');
      }
      ReportWorker.instance = new ReportWorker(queueManager);
    }
    return ReportWorker.instance;
  }

  private registerWorker(): void {
    this.queueManager.registerWorker(
      QueueName.REPORTS,
      this.processReportJob.bind(this),
      {
        concurrency: 2, // Max 2 concurrent report generations
        limiter: {
          max: 10, // Max 10 reports per minute
          duration: 60000,
        },
      }
    );

    this.logger.info('Report worker registered');
  }

  private async processReportJob(job: Job<ReportJob>): Promise<ReportResult> {
    const jobData = job.data;
    const reportKey = `${jobData.projectId}-${jobData.reportType}`;

    this.logger.info(`Processing report generation job ${job.id}`, {
      projectId: jobData.projectId,
      reportType: jobData.reportType,
      format: jobData.format,
    });

    if (this.activeReports.has(reportKey)) {
      throw new Error(
        `Report generation already active for ${jobData.reportType} on project ${jobData.projectId}`
      );
    }

    this.activeReports.set(reportKey, jobData);

    const startTime = new Date();
    const reportId = `report-${jobData.projectId}-${Date.now()}`;

    try {
      await job.updateProgress(10);

      // 1. Gather data for the report
      const reportData = await this.gatherReportData(jobData);

      await job.updateProgress(40);

      // 2. Generate report based on format
      let filePath: string;
      let pageCount: number | undefined;

      switch (jobData.format) {
        case 'pdf':
          const pdfResult = await this.generatePDFReport(reportId, jobData, reportData);
          filePath = pdfResult.filePath;
          pageCount = pdfResult.pageCount;
          break;

        case 'excel':
          filePath = await this.generateExcelReport(reportId, jobData, reportData);
          break;

        case 'csv':
          filePath = await this.generateCSVReport(reportId, jobData, reportData);
          break;

        case 'json':
          filePath = await this.generateJSONReport(reportId, jobData, reportData);
          break;

        default:
          throw new Error(`Unsupported report format: ${jobData.format}`);
      }

      await job.updateProgress(80);

      // 3. Save report metadata to database
      await this.saveReportMetadata(reportId, jobData, filePath);

      await job.updateProgress(90);

      // 4. Send report via email if recipients specified
      let emailsSent = 0;
      if (jobData.recipients && jobData.recipients.length > 0) {
        emailsSent = await this.emailReport(reportId, jobData, filePath);
      }

      await job.updateProgress(100);

      const endTime = new Date();

      // Get file size
      const fs = require('fs');
      const stats = fs.statSync(filePath);

      const result: ReportResult = {
        reportId,
        projectId: jobData.projectId,
        reportType: jobData.reportType,
        format: jobData.format,
        filePath,
        fileSize: stats.size,
        pageCount,
        recordCount: this.countRecords(reportData),
        generationTime: endTime.getTime() - startTime.getTime(),
        startTime,
        endTime,
        emailsSent,
      };

      this.logger.info(`Report generated successfully`, {
        jobId: job.id,
        reportId,
        format: jobData.format,
        fileSize: stats.size,
      });

      return result;
    } catch (error) {
      this.logger.error(`Report generation failed`, {
        jobId: job.id,
        projectId: jobData.projectId,
        error,
      });

      throw error;
    } finally {
      this.activeReports.delete(reportKey);
    }
  }

  private async gatherReportData(jobData: ReportJob): Promise<ReportData> {
    const { projectId, reportType, dateRange } = jobData;

    // Gather project info
    const project = await this.getProjectInfo(projectId);

    const reportData: ReportData = {
      project,
      summary: {},
    };

    // Gather data based on report type
    switch (reportType) {
      case 'rankings':
        reportData.rankings = await this.getRankingsData(projectId, dateRange);
        reportData.summary.totalKeywords = reportData.rankings.length;
        reportData.summary.averagePosition =
          reportData.rankings.reduce((sum, r) => sum + r.position, 0) /
          reportData.rankings.length;
        break;

      case 'keywords':
        reportData.keywords = await this.getKeywordsData(projectId, dateRange);
        reportData.summary.totalKeywords = reportData.keywords.length;
        break;

      case 'backlinks':
        reportData.backlinks = await this.getBacklinksData(projectId, dateRange);
        reportData.summary.totalBacklinks = reportData.backlinks.length;
        break;

      case 'competitor':
        reportData.competitors = await this.getCompetitorsData(projectId, dateRange);
        break;

      case 'comprehensive':
        // Include all data types
        reportData.rankings = await this.getRankingsData(projectId, dateRange);
        reportData.keywords = await this.getKeywordsData(projectId, dateRange);
        reportData.backlinks = await this.getBacklinksData(projectId, dateRange);
        reportData.competitors = await this.getCompetitorsData(projectId, dateRange);

        reportData.summary = {
          totalKeywords: reportData.rankings.length,
          averagePosition:
            reportData.rankings.reduce((sum, r) => sum + r.position, 0) /
            reportData.rankings.length,
          totalBacklinks: reportData.backlinks.length,
        };
        break;

      default:
        throw new Error(`Unknown report type: ${reportType}`);
    }

    return reportData;
  }

  private async generatePDFReport(
    reportId: string,
    jobData: ReportJob,
    reportData: ReportData
  ): Promise<{ filePath: string; pageCount: number }> {
    const filePath = join(this.reportsDirectory, `${reportId}.pdf`);

    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({ size: 'A4', margin: 50 });
        const stream = createWriteStream(filePath);

        doc.pipe(stream);

        // Title page
        doc.fontSize(24).text(`${jobData.reportType.toUpperCase()} Report`, { align: 'center' });
        doc.moveDown();
        doc.fontSize(14).text(`Project: ${reportData.project.name}`, { align: 'center' });
        doc.text(`Domain: ${reportData.project.domain}`, { align: 'center' });
        doc.moveDown();
        doc
          .fontSize(12)
          .text(
            `Generated: ${new Date().toLocaleDateString()}`,
            { align: 'center' }
          );

        doc.addPage();

        // Summary section
        doc.fontSize(18).text('Summary', { underline: true });
        doc.moveDown();

        Object.entries(reportData.summary).forEach(([key, value]) => {
          doc
            .fontSize(12)
            .text(`${this.formatLabel(key)}: ${value}`);
        });

        doc.addPage();

        // Data sections
        if (reportData.rankings) {
          this.addRankingsTableToPDF(doc, reportData.rankings);
        }

        if (reportData.keywords) {
          doc.addPage();
          this.addKeywordsTableToPDF(doc, reportData.keywords);
        }

        if (reportData.backlinks) {
          doc.addPage();
          this.addBacklinksTableToPDF(doc, reportData.backlinks);
        }

        doc.end();

        stream.on('finish', () => {
          resolve({ filePath, pageCount: (doc as any).bufferedPageRange().count });
        });

        stream.on('error', reject);
      } catch (error) {
        reject(error);
      }
    });
  }

  private addRankingsTableToPDF(doc: any, rankings: any[]): void {
    doc.fontSize(16).text('Rankings', { underline: true });
    doc.moveDown();

    // Table headers
    const y = doc.y;
    doc.fontSize(10).text('Keyword', 50, y, { width: 200 });
    doc.text('Position', 260, y, { width: 60 });
    doc.text('Change', 330, y, { width: 60 });
    doc.text('Volume', 400, y, { width: 80 });

    doc.moveDown();

    // Table rows
    rankings.slice(0, 50).forEach(ranking => {
      const y = doc.y;
      doc.fontSize(9).text(ranking.keyword, 50, y, { width: 200 });
      doc.text(ranking.position.toString(), 260, y, { width: 60 });
      doc.text(
        ranking.change > 0 ? `+${ranking.change}` : ranking.change.toString(),
        330,
        y,
        { width: 60 }
      );
      doc.text(ranking.searchVolume.toLocaleString(), 400, y, { width: 80 });

      doc.moveDown(0.5);
    });
  }

  private addKeywordsTableToPDF(doc: any, keywords: any[]): void {
    doc.fontSize(16).text('Keywords', { underline: true });
    doc.moveDown();

    keywords.slice(0, 50).forEach(keyword => {
      doc
        .fontSize(10)
        .text(`${keyword.keyword} - Volume: ${keyword.volume}, Difficulty: ${keyword.difficulty}`);
      doc.moveDown(0.3);
    });
  }

  private addBacklinksTableToPDF(doc: any, backlinks: any[]): void {
    doc.fontSize(16).text('Backlinks', { underline: true });
    doc.moveDown();

    backlinks.slice(0, 50).forEach(backlink => {
      doc
        .fontSize(9)
        .text(
          `${backlink.sourceUrl} - DR: ${backlink.domainRating}, ${backlink.isDofollow ? 'Dofollow' : 'Nofollow'}`
        );
      doc.moveDown(0.3);
    });
  }

  private async generateExcelReport(
    reportId: string,
    jobData: ReportJob,
    reportData: ReportData
  ): Promise<string> {
    const filePath = join(this.reportsDirectory, `${reportId}.xlsx`);

    const workbook = new ExcelJS.Workbook();

    // Summary sheet
    const summarySheet = workbook.addWorksheet('Summary');
    summarySheet.columns = [
      { header: 'Metric', key: 'metric', width: 30 },
      { header: 'Value', key: 'value', width: 20 },
    ];

    Object.entries(reportData.summary).forEach(([key, value]) => {
      summarySheet.addRow({ metric: this.formatLabel(key), value });
    });

    // Rankings sheet
    if (reportData.rankings) {
      const rankingsSheet = workbook.addWorksheet('Rankings');
      rankingsSheet.columns = [
        { header: 'Keyword', key: 'keyword', width: 30 },
        { header: 'Position', key: 'position', width: 12 },
        { header: 'Change', key: 'change', width: 12 },
        { header: 'Search Volume', key: 'searchVolume', width: 15 },
        { header: 'URL', key: 'url', width: 50 },
      ];

      reportData.rankings.forEach(ranking => {
        rankingsSheet.addRow(ranking);
      });

      // Style header row
      rankingsSheet.getRow(1).font = { bold: true };
    }

    // Keywords sheet
    if (reportData.keywords) {
      const keywordsSheet = workbook.addWorksheet('Keywords');
      keywordsSheet.columns = [
        { header: 'Keyword', key: 'keyword', width: 30 },
        { header: 'Volume', key: 'volume', width: 12 },
        { header: 'Difficulty', key: 'difficulty', width: 12 },
        { header: 'CPC', key: 'cpc', width: 12 },
        { header: 'Trend', key: 'trend', width: 15 },
      ];

      reportData.keywords.forEach(keyword => {
        keywordsSheet.addRow(keyword);
      });

      keywordsSheet.getRow(1).font = { bold: true };
    }

    // Backlinks sheet
    if (reportData.backlinks) {
      const backlinksSheet = workbook.addWorksheet('Backlinks');
      backlinksSheet.columns = [
        { header: 'Source URL', key: 'sourceUrl', width: 50 },
        { header: 'Target URL', key: 'targetUrl', width: 50 },
        { header: 'Anchor Text', key: 'anchorText', width: 30 },
        { header: 'Domain Rating', key: 'domainRating', width: 15 },
        { header: 'Follow', key: 'isDofollow', width: 12 },
      ];

      reportData.backlinks.forEach(backlink => {
        backlinksSheet.addRow({
          ...backlink,
          isDofollow: backlink.isDofollow ? 'Dofollow' : 'Nofollow',
        });
      });

      backlinksSheet.getRow(1).font = { bold: true };
    }

    await workbook.xlsx.writeFile(filePath);

    return filePath;
  }

  private async generateCSVReport(
    reportId: string,
    jobData: ReportJob,
    reportData: ReportData
  ): Promise<string> {
    const filePath = join(this.reportsDirectory, `${reportId}.csv`);

    // Generate CSV based on primary data type
    let csvContent = '';

    if (reportData.rankings) {
      csvContent = this.convertToCSV(reportData.rankings, [
        'keyword',
        'position',
        'change',
        'searchVolume',
        'url',
      ]);
    } else if (reportData.keywords) {
      csvContent = this.convertToCSV(reportData.keywords, [
        'keyword',
        'volume',
        'difficulty',
        'cpc',
        'trend',
      ]);
    } else if (reportData.backlinks) {
      csvContent = this.convertToCSV(reportData.backlinks, [
        'sourceUrl',
        'targetUrl',
        'anchorText',
        'domainRating',
        'isDofollow',
      ]);
    }

    const fs = require('fs');
    fs.writeFileSync(filePath, csvContent);

    return filePath;
  }

  private async generateJSONReport(
    reportId: string,
    jobData: ReportJob,
    reportData: ReportData
  ): Promise<string> {
    const filePath = join(this.reportsDirectory, `${reportId}.json`);

    const fs = require('fs');
    fs.writeFileSync(filePath, JSON.stringify(reportData, null, 2));

    return filePath;
  }

  private convertToCSV(data: any[], columns: string[]): string {
    const header = columns.join(',');
    const rows = data.map(item =>
      columns.map(col => JSON.stringify(item[col] || '')).join(',')
    );

    return [header, ...rows].join('\n');
  }

  private formatLabel(key: string): string {
    return key
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, str => str.toUpperCase())
      .trim();
  }

  private countRecords(reportData: ReportData): number {
    let count = 0;

    if (reportData.rankings) count += reportData.rankings.length;
    if (reportData.keywords) count += reportData.keywords.length;
    if (reportData.backlinks) count += reportData.backlinks.length;
    if (reportData.competitors) count += reportData.competitors.length;

    return count;
  }

  private async emailReport(
    reportId: string,
    jobData: ReportJob,
    filePath: string
  ): Promise<number> {
    // Queue email job with report attachment
    await this.queueManager.addJob(
      QueueName.EMAIL,
      'send-report',
      {
        type: 'report-delivery',
        recipients: jobData.recipients,
        subject: `${jobData.reportType.toUpperCase()} Report - ${new Date().toLocaleDateString()}`,
        attachments: [
          {
            filename: `${reportId}.${jobData.format}`,
            path: filePath,
          },
        ],
      },
      { priority: JobPriority.NORMAL }
    );

    return jobData.recipients?.length || 0;
  }

  // Placeholder data methods
  private async getProjectInfo(projectId: string): Promise<any> {
    // TODO: Fetch from database
    return {
      id: projectId,
      name: 'Example Project',
      domain: 'example.com',
    };
  }

  private async getRankingsData(projectId: string, dateRange: any): Promise<any[]> {
    // TODO: Fetch from database
    return [];
  }

  private async getKeywordsData(projectId: string, dateRange: any): Promise<any[]> {
    // TODO: Fetch from database
    return [];
  }

  private async getBacklinksData(projectId: string, dateRange: any): Promise<any[]> {
    // TODO: Fetch from database
    return [];
  }

  private async getCompetitorsData(projectId: string, dateRange: any): Promise<any[]> {
    // TODO: Fetch from database
    return [];
  }

  private async saveReportMetadata(reportId: string, jobData: ReportJob, filePath: string): Promise<void> {
    // TODO: Save to database
    this.logger.debug(`Saving report metadata`, { reportId });
  }

  public async queueReport(jobData: ReportJob): Promise<Job> {
    const priority =
      jobData.frequency === 'daily' ? JobPriority.NORMAL : JobPriority.LOW;

    const job = await this.queueManager.addJob(
      QueueName.REPORTS,
      `report-${jobData.projectId}-${jobData.reportType}`,
      jobData,
      { priority }
    );

    this.logger.info(`Report job queued: ${job.id}`, {
      projectId: jobData.projectId,
      reportType: jobData.reportType,
    });

    return job;
  }

  public getActiveReports(): ReportJob[] {
    return Array.from(this.activeReports.values());
  }
}

export default ReportWorker;
