/**
 * @fileoverview Content Calendar Service
 * 
 * Content scheduling and publishing:
 * - Calendar view of content
 * - Publishing schedules
 * - Deadline tracking
 * - Team assignments
 * - Status workflows
 */

import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, LessThan, MoreThan, In } from 'typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import { EventEmitter2 } from '@nestjs/event-emitter';
import {
  CalendarEntry,
  CalendarEntryStatus,
  ContentType,
  RecurrencePattern,
} from './entities/calendar.entity';

// ═══════════════════════════════════════════════════════════════════════════
// INTERFACES
// ═══════════════════════════════════════════════════════════════════════════

export interface CreateEntryInput {
  projectId: string;
  title: string;
  contentType: ContentType;
  scheduledDate: Date;
  deadline?: Date;
  assigneeId?: string;
  targetKeyword?: string;
  targetUrl?: string;
  notes?: string;
  tags?: string[];
  recurrence?: RecurrencePattern;
}

export interface CalendarView {
  entries: CalendarEntry[];
  period: { start: Date; end: Date };
  stats: {
    total: number;
    byStatus: Record<CalendarEntryStatus, number>;
    byType: Record<ContentType, number>;
    overdue: number;
    dueThisWeek: number;
  };
}

export interface ContentPlan {
  weekNumber: number;
  year: number;
  entries: CalendarEntry[];
  contentMix: {
    type: ContentType;
    count: number;
    percentage: number;
  }[];
  keywordCoverage: {
    keyword: string;
    status: 'planned' | 'in_progress' | 'published';
  }[];
}

// ═══════════════════════════════════════════════════════════════════════════
// SERVICE
// ═══════════════════════════════════════════════════════════════════════════

@Injectable()
export class ContentCalendarService {
  private readonly logger = new Logger(ContentCalendarService.name);

  constructor(
    @InjectRepository(CalendarEntry)
    private readonly entryRepo: Repository<CalendarEntry>,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  /**
   * Create a new calendar entry
   */
  async createEntry(
    tenantId: string,
    createdBy: string,
    input: CreateEntryInput,
  ): Promise<CalendarEntry> {
    const entry = this.entryRepo.create({
      tenantId,
      createdBy,
      ...input,
      status: CalendarEntryStatus.IDEA,
    });

    await this.entryRepo.save(entry);

    // Create recurring entries if pattern specified
    if (input.recurrence && input.recurrence !== RecurrencePattern.NONE) {
      await this.createRecurringEntries(entry, input.recurrence, 12); // 12 occurrences
    }

    this.eventEmitter.emit('calendar.entry-created', {
      entryId: entry.id,
      tenantId,
      title: entry.title,
    });

    return entry;
  }

  /**
   * Get calendar view for a date range
   */
  async getCalendarView(
    tenantId: string,
    projectId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<CalendarView> {
    const entries = await this.entryRepo.find({
      where: {
        tenantId,
        projectId,
        scheduledDate: Between(startDate, endDate),
      },
      order: { scheduledDate: 'ASC' },
    });

    // Calculate stats
    const byStatus: Record<CalendarEntryStatus, number> = {
      [CalendarEntryStatus.IDEA]: 0,
      [CalendarEntryStatus.PLANNED]: 0,
      [CalendarEntryStatus.IN_PROGRESS]: 0,
      [CalendarEntryStatus.REVIEW]: 0,
      [CalendarEntryStatus.APPROVED]: 0,
      [CalendarEntryStatus.SCHEDULED]: 0,
      [CalendarEntryStatus.PUBLISHED]: 0,
      [CalendarEntryStatus.ARCHIVED]: 0,
    };

    const byType: Record<ContentType, number> = {
      [ContentType.BLOG_POST]: 0,
      [ContentType.LANDING_PAGE]: 0,
      [ContentType.PRODUCT_PAGE]: 0,
      [ContentType.CATEGORY_PAGE]: 0,
      [ContentType.GUIDE]: 0,
      [ContentType.CASE_STUDY]: 0,
      [ContentType.VIDEO]: 0,
      [ContentType.INFOGRAPHIC]: 0,
      [ContentType.SOCIAL_POST]: 0,
      [ContentType.EMAIL]: 0,
      [ContentType.PRESS_RELEASE]: 0,
      [ContentType.GUEST_POST]: 0,
    };

    const now = new Date();
    const weekFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    let overdue = 0;
    let dueThisWeek = 0;

    for (const entry of entries) {
      byStatus[entry.status]++;
      byType[entry.contentType]++;

      if (entry.deadline) {
        if (entry.deadline < now && entry.status !== CalendarEntryStatus.PUBLISHED) {
          overdue++;
        } else if (entry.deadline <= weekFromNow) {
          dueThisWeek++;
        }
      }
    }

    return {
      entries,
      period: { start: startDate, end: endDate },
      stats: {
        total: entries.length,
        byStatus,
        byType,
        overdue,
        dueThisWeek,
      },
    };
  }

  /**
   * Get weekly content plan
   */
  async getWeeklyPlan(
    tenantId: string,
    projectId: string,
    weekNumber: number,
    year: number,
  ): Promise<ContentPlan> {
    const { start, end } = this.getWeekDates(weekNumber, year);

    const entries = await this.entryRepo.find({
      where: {
        tenantId,
        projectId,
        scheduledDate: Between(start, end),
      },
      order: { scheduledDate: 'ASC' },
    });

    // Calculate content mix
    const typeCounts: Record<ContentType, number> = {} as any;
    for (const entry of entries) {
      typeCounts[entry.contentType] = (typeCounts[entry.contentType] || 0) + 1;
    }

    const contentMix = Object.entries(typeCounts).map(([type, count]) => ({
      type: type as ContentType,
      count,
      percentage: Math.round((count / entries.length) * 100),
    }));

    // Keyword coverage
    const keywordCoverage = entries
      .filter(e => e.targetKeyword)
      .map(e => ({
        keyword: e.targetKeyword!,
        status: this.mapStatusToKeywordStatus(e.status),
      }));

    return {
      weekNumber,
      year,
      entries,
      contentMix,
      keywordCoverage,
    };
  }

  /**
   * Update entry status
   */
  async updateStatus(
    entryId: string,
    newStatus: CalendarEntryStatus,
    userId: string,
  ): Promise<CalendarEntry> {
    const entry = await this.entryRepo.findOneOrFail({
      where: { id: entryId },
    });

    const oldStatus = entry.status;
    entry.status = newStatus;

    // Track status-specific timestamps
    if (newStatus === CalendarEntryStatus.PUBLISHED) {
      entry.publishedAt = new Date();
    }

    await this.entryRepo.save(entry);

    this.eventEmitter.emit('calendar.status-changed', {
      entryId,
      oldStatus,
      newStatus,
      changedBy: userId,
    });

    return entry;
  }

  /**
   * Reschedule entry
   */
  async reschedule(
    entryId: string,
    newDate: Date,
    reason?: string,
  ): Promise<CalendarEntry> {
    const entry = await this.entryRepo.findOneOrFail({
      where: { id: entryId },
    });

    const oldDate = entry.scheduledDate;
    entry.scheduledDate = newDate;

    // Adjust deadline proportionally if exists
    if (entry.deadline) {
      const daysDiff = Math.ceil(
        (newDate.getTime() - oldDate.getTime()) / (24 * 60 * 60 * 1000)
      );
      entry.deadline = new Date(entry.deadline.getTime() + daysDiff * 24 * 60 * 60 * 1000);
    }

    // Add to notes
    if (reason) {
      entry.notes = `${entry.notes || ''}\n[Rescheduled: ${reason}]`;
    }

    await this.entryRepo.save(entry);

    return entry;
  }

  /**
   * Assign entry to team member
   */
  async assignTo(entryId: string, assigneeId: string): Promise<CalendarEntry> {
    const entry = await this.entryRepo.findOneOrFail({
      where: { id: entryId },
    });

    entry.assigneeId = assigneeId;
    await this.entryRepo.save(entry);

    this.eventEmitter.emit('calendar.entry-assigned', {
      entryId,
      assigneeId,
    });

    return entry;
  }

  /**
   * Get overdue entries
   */
  async getOverdueEntries(tenantId: string): Promise<CalendarEntry[]> {
    return this.entryRepo.find({
      where: {
        tenantId,
        deadline: LessThan(new Date()),
        status: In([
          CalendarEntryStatus.IDEA,
          CalendarEntryStatus.PLANNED,
          CalendarEntryStatus.IN_PROGRESS,
          CalendarEntryStatus.REVIEW,
        ]),
      },
      order: { deadline: 'ASC' },
    });
  }

  /**
   * Get upcoming deadlines
   */
  async getUpcomingDeadlines(
    tenantId: string,
    days: number = 7,
  ): Promise<CalendarEntry[]> {
    const now = new Date();
    const future = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

    return this.entryRepo.find({
      where: {
        tenantId,
        deadline: Between(now, future),
        status: In([
          CalendarEntryStatus.PLANNED,
          CalendarEntryStatus.IN_PROGRESS,
          CalendarEntryStatus.REVIEW,
        ]),
      },
      order: { deadline: 'ASC' },
    });
  }

  /**
   * Bulk create from keyword clusters
   */
  async createFromKeywordClusters(
    tenantId: string,
    projectId: string,
    createdBy: string,
    clusters: Array<{
      id: string;
      name: string;
      primaryKeyword: string;
      contentSuggestions: Array<{
        type: 'pillar' | 'cluster' | 'supporting';
        title: string;
      }>;
    }>,
    startDate: Date,
    intervalDays: number = 7,
  ): Promise<CalendarEntry[]> {
    const entries: CalendarEntry[] = [];
    let currentDate = new Date(startDate);

    for (const cluster of clusters) {
      for (const suggestion of cluster.contentSuggestions) {
        const entry = this.entryRepo.create({
          tenantId,
          projectId,
          createdBy,
          title: suggestion.title,
          contentType: this.mapSuggestionTypeToContentType(suggestion.type),
          scheduledDate: new Date(currentDate),
          deadline: new Date(currentDate.getTime() - 2 * 24 * 60 * 60 * 1000), // 2 days before
          targetKeyword: cluster.primaryKeyword,
          tags: [cluster.name, suggestion.type],
          status: CalendarEntryStatus.PLANNED,
          metadata: {
            clusterId: cluster.id,
            suggestionType: suggestion.type,
          },
        });

        entries.push(entry);
        currentDate = new Date(currentDate.getTime() + intervalDays * 24 * 60 * 60 * 1000);
      }
    }

    await this.entryRepo.save(entries);

    return entries;
  }

  /**
   * Check for deadline reminders (cron job)
   */
  @Cron(CronExpression.EVERY_HOUR)
  async checkDeadlineReminders() {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);

    const dayAfterTomorrow = new Date(tomorrow);
    dayAfterTomorrow.setDate(dayAfterTomorrow.getDate() + 1);

    const entries = await this.entryRepo.find({
      where: {
        deadline: Between(tomorrow, dayAfterTomorrow),
        status: In([
          CalendarEntryStatus.PLANNED,
          CalendarEntryStatus.IN_PROGRESS,
        ]),
      },
    });

    for (const entry of entries) {
      this.eventEmitter.emit('calendar.deadline-approaching', {
        entryId: entry.id,
        title: entry.title,
        deadline: entry.deadline,
        assigneeId: entry.assigneeId,
      });
    }
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // PRIVATE METHODS
  // ═══════════════════════════════════════════════════════════════════════════

  private async createRecurringEntries(
    baseEntry: CalendarEntry,
    pattern: RecurrencePattern,
    count: number,
  ) {
    const entries: CalendarEntry[] = [];
    let currentDate = new Date(baseEntry.scheduledDate);

    for (let i = 1; i <= count; i++) {
      currentDate = this.getNextOccurrence(currentDate, pattern);

      const entry = this.entryRepo.create({
        ...baseEntry,
        id: undefined,
        scheduledDate: new Date(currentDate),
        deadline: baseEntry.deadline
          ? new Date(currentDate.getTime() - (baseEntry.scheduledDate.getTime() - baseEntry.deadline.getTime()))
          : undefined,
        parentEntryId: baseEntry.id,
        status: CalendarEntryStatus.PLANNED,
      });

      entries.push(entry);
    }

    await this.entryRepo.save(entries);
  }

  private getNextOccurrence(date: Date, pattern: RecurrencePattern): Date {
    const next = new Date(date);

    switch (pattern) {
      case RecurrencePattern.DAILY:
        next.setDate(next.getDate() + 1);
        break;
      case RecurrencePattern.WEEKLY:
        next.setDate(next.getDate() + 7);
        break;
      case RecurrencePattern.BIWEEKLY:
        next.setDate(next.getDate() + 14);
        break;
      case RecurrencePattern.MONTHLY:
        next.setMonth(next.getMonth() + 1);
        break;
      case RecurrencePattern.QUARTERLY:
        next.setMonth(next.getMonth() + 3);
        break;
    }

    return next;
  }

  private getWeekDates(weekNumber: number, year: number): { start: Date; end: Date } {
    const simple = new Date(year, 0, 1 + (weekNumber - 1) * 7);
    const dow = simple.getDay();
    const start = new Date(simple);
    if (dow <= 4) start.setDate(simple.getDate() - simple.getDay() + 1);
    else start.setDate(simple.getDate() + 8 - simple.getDay());
    
    const end = new Date(start);
    end.setDate(end.getDate() + 6);
    end.setHours(23, 59, 59, 999);

    return { start, end };
  }

  private mapStatusToKeywordStatus(
    status: CalendarEntryStatus,
  ): 'planned' | 'in_progress' | 'published' {
    if (status === CalendarEntryStatus.PUBLISHED) return 'published';
    if ([CalendarEntryStatus.IN_PROGRESS, CalendarEntryStatus.REVIEW, CalendarEntryStatus.APPROVED].includes(status)) {
      return 'in_progress';
    }
    return 'planned';
  }

  private mapSuggestionTypeToContentType(
    type: 'pillar' | 'cluster' | 'supporting',
  ): ContentType {
    switch (type) {
      case 'pillar':
        return ContentType.GUIDE;
      case 'cluster':
        return ContentType.BLOG_POST;
      case 'supporting':
        return ContentType.BLOG_POST;
    }
  }
}
