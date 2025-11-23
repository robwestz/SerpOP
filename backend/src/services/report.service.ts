import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Report, ReportType, ReportFormat, ReportStatus } from '../database/entities/Report.entity';
import { Project } from '../database/entities/Project.entity';

export interface CreateReportDto {
  projectId: string;
  name: string;
  type: ReportType;
  format: ReportFormat;
  config: {
    period?: {
      start: Date;
      end: Date;
    };
    sections?: string[];
    includeCharts?: boolean;
    includeRawData?: boolean;
    compareWithPrevious?: boolean;
    keywordIds?: string[];
    competitorIds?: string[];
  };
  recipients?: string[];
  sendEmail?: boolean;
}

@Injectable()
export class ReportService {
  constructor(
    @InjectRepository(Report)
    private reportRepository: Repository<Report>,
    @InjectRepository(Project)
    private projectRepository: Repository<Project>,
  ) {}

  async create(tenantId: string, userId: string, dto: CreateReportDto): Promise<{ report: Report; jobId: string }> {
    const project = await this.projectRepository.findOne({
      where: { id: dto.projectId, tenantId, deletedAt: null },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    const report = this.reportRepository.create({
      ...dto,
      tenantId,
      userId,
      status: 'queued',
    });

    await this.reportRepository.save(report);

    // Queue report generation job
    const jobId = `report-job-${report.id}-${Date.now()}`;

    return { report, jobId };
  }

  async findAll(
    tenantId: string,
    filters: {
      projectId?: string;
      type?: ReportType;
      status?: ReportStatus;
      page?: number;
      limit?: number;
    }
  ): Promise<{ reports: Report[]; total: number }> {
    const { projectId, type, status, page = 1, limit = 20 } = filters;

    const queryBuilder = this.reportRepository.createQueryBuilder('report')
      .where('report.tenantId = :tenantId', { tenantId })
      .andWhere('report.deletedAt IS NULL');

    if (projectId) {
      queryBuilder.andWhere('report.projectId = :projectId', { projectId });
    }

    if (type) {
      queryBuilder.andWhere('report.type = :type', { type });
    }

    if (status) {
      queryBuilder.andWhere('report.status = :status', { status });
    }

    queryBuilder.orderBy('report.createdAt', 'DESC');

    const skip = (page - 1) * limit;
    queryBuilder.skip(skip).take(limit);

    const [reports, total] = await queryBuilder.getManyAndCount();
    return { reports, total };
  }

  async findOne(id: string, tenantId: string): Promise<Report> {
    const report = await this.reportRepository.findOne({
      where: { id, tenantId, deletedAt: null },
      relations: ['project'],
    });

    if (!report) {
      throw new NotFoundException('Report not found');
    }

    return report;
  }

  async delete(id: string, tenantId: string): Promise<void> {
    const report = await this.findOne(id, tenantId);
    report.deletedAt = new Date();
    await this.reportRepository.save(report);

    // TODO: Delete file from storage
  }

  async regenerate(id: string, tenantId: string): Promise<{ jobId: string }> {
    const report = await this.findOne(id, tenantId);

    report.status = 'queued';
    await this.reportRepository.save(report);

    const jobId = `report-job-${report.id}-${Date.now()}`;

    return { jobId };
  }

  async markComplete(
    reportId: string,
    fileUrl: string,
    fileSize: number,
    pageCount?: number,
    generationTime?: number
  ): Promise<void> {
    const report = await this.reportRepository.findOne({ where: { id: reportId } });

    if (!report) {
      throw new NotFoundException('Report not found');
    }

    report.status = 'completed';
    report.fileUrl = fileUrl;
    report.fileSize = fileSize;
    report.pageCount = pageCount;
    report.generationTime = generationTime;
    await this.reportRepository.save(report);
  }

  async markFailed(reportId: string, error: string): Promise<void> {
    const report = await this.reportRepository.findOne({ where: { id: reportId } });

    if (!report) {
      throw new NotFoundException('Report not found');
    }

    report.status = 'failed';
    report.error = error;
    await this.reportRepository.save(report);
  }

  generateSignedDownloadUrl(report: Report): string {
    // In production, generate signed URL with expiration
    return `/reports/download/${report.id}`;
  }
}
