import { Injectable } from '@nestjs/common';
import { PdfGenerator } from './pdf-generator';
import { ExcelGenerator } from './excel-generator';

export type ExportFormat = 'pdf' | 'excel';
export type ExportType = 'keywords' | 'rankings' | 'analytics' | 'custom';

export interface ExportOptions {
  format: ExportFormat;
  type: ExportType;
  title: string;
  data: any;
  metadata?: {
    tenant?: string;
    project?: string;
    dateRange?: { from: Date; to: Date };
  };
}

@Injectable()
export class ExportService {
  /**
   * Export data to PDF or Excel
   */
  async exportData(options: ExportOptions): Promise<Buffer> {
    if (options.format === 'pdf') {
      return this.exportToPdf(options);
    } else {
      return this.exportToExcel(options);
    }
  }

  /**
   * Export to PDF
   */
  private async exportToPdf(options: ExportOptions): Promise<Buffer> {
    const generator = new PdfGenerator({
      title: options.title,
      author: 'SEO Intelligence Platform',
      subject: `${options.type} Report`,
      keywords: [options.type, 'SEO', 'Report'],
    });

    // Add title and metadata
    generator.addTitle(options.title);

    if (options.metadata) {
      const metadata: Record<string, string> = {};

      if (options.metadata.tenant) {
        metadata['Organization'] = options.metadata.tenant;
      }
      if (options.metadata.project) {
        metadata['Project'] = options.metadata.project;
      }
      if (options.metadata.dateRange) {
        metadata['Date Range'] = `${options.metadata.dateRange.from.toLocaleDateString()} - ${options.metadata.dateRange.to.toLocaleDateString()}`;
      }
      metadata['Generated'] = new Date().toLocaleString();

      generator.addKeyValuePairs(metadata);
      generator.addHorizontalLine();
    }

    // Add data based on type
    switch (options.type) {
      case 'keywords':
        this.addKeywordsToPdf(generator, options.data);
        break;
      case 'rankings':
        this.addRankingsToPdf(generator, options.data);
        break;
      case 'analytics':
        this.addAnalyticsToPdf(generator, options.data);
        break;
      case 'custom':
        this.addCustomDataToPdf(generator, options.data);
        break;
    }

    // Add footer
    generator.addFooter(
      '© SEO Intelligence Platform - Confidential'
    );

    return generator.generate();
  }

  /**
   * Export to Excel
   */
  private async exportToExcel(options: ExportOptions): Promise<Buffer> {
    const generator = new ExcelGenerator({
      title: options.title,
      author: 'SEO Intelligence Platform',
      subject: `${options.type} Report`,
      keywords: [options.type, 'SEO', 'Report'],
    });

    // Add summary sheet
    if (options.metadata) {
      const summary: Record<string, string> = {
        'Report Title': options.title,
        'Report Type': options.type,
        'Generated': new Date().toLocaleString(),
      };

      if (options.metadata.tenant) {
        summary['Organization'] = options.metadata.tenant;
      }
      if (options.metadata.project) {
        summary['Project'] = options.metadata.project;
      }
      if (options.metadata.dateRange) {
        summary['Date Range'] = `${options.metadata.dateRange.from.toLocaleDateString()} - ${options.metadata.dateRange.to.toLocaleDateString()}`;
      }

      generator.addSummarySheet('Summary', summary);
    }

    // Add data based on type
    switch (options.type) {
      case 'keywords':
        this.addKeywordsToExcel(generator, options.data);
        break;
      case 'rankings':
        this.addRankingsToExcel(generator, options.data);
        break;
      case 'analytics':
        this.addAnalyticsToExcel(generator, options.data);
        break;
      case 'custom':
        this.addCustomDataToExcel(generator, options.data);
        break;
    }

    return generator.generate();
  }

  /**
   * Add keywords data to PDF
   */
  private addKeywordsToPdf(generator: PdfGenerator, data: any): void {
    generator.addHeading('Keywords Report', 1);

    if (data.summary) {
      generator.addHeading('Summary', 2);
      generator.addKeyValuePairs({
        'Total Keywords': data.summary.total || 0,
        'Average Search Volume': data.summary.avgSearchVolume || 0,
        'Average Difficulty': data.summary.avgDifficulty || 0,
        'Total Monthly Searches': data.summary.totalSearches || 0,
      });
    }

    if (data.keywords && data.keywords.length > 0) {
      generator.addHeading('Keywords Details', 2);
      generator.addTable(
        [
          { header: 'Keyword', key: 'keyword', width: 150 },
          { header: 'Search Volume', key: 'searchVolume', width: 80, align: 'right' },
          { header: 'Difficulty', key: 'difficulty', width: 70, align: 'right' },
          { header: 'CPC', key: 'cpc', width: 60, align: 'right' },
          { header: 'Intent', key: 'intent', width: 80 },
        ],
        data.keywords.map((kw: any) => ({
          keyword: kw.keyword || kw.text || '',
          searchVolume: kw.searchVolume || kw.search_volume || 0,
          difficulty: kw.difficulty || 0,
          cpc: kw.cpc ? `$${kw.cpc.toFixed(2)}` : '$0.00',
          intent: kw.intent || kw.search_intent || 'N/A',
        }))
      );
    }

    if (data.chart) {
      generator.addPageBreak();
      generator.addSimpleChart(data.chart);
    }
  }

  /**
   * Add rankings data to PDF
   */
  private addRankingsToPdf(generator: PdfGenerator, data: any): void {
    generator.addHeading('Rankings Report', 1);

    if (data.summary) {
      generator.addHeading('Summary', 2);
      generator.addKeyValuePairs({
        'Total Rankings': data.summary.total || 0,
        'Average Position': data.summary.avgPosition?.toFixed(2) || 0,
        'Top 3 Keywords': data.summary.top3 || 0,
        'Top 10 Keywords': data.summary.top10 || 0,
        'Improved': data.summary.improved || 0,
        'Declined': data.summary.declined || 0,
      });
    }

    if (data.rankings && data.rankings.length > 0) {
      generator.addHeading('Rankings Details', 2);
      generator.addTable(
        [
          { header: 'Keyword', key: 'keyword', width: 150 },
          { header: 'Position', key: 'position', width: 60, align: 'center' },
          { header: 'Change', key: 'change', width: 60, align: 'center' },
          { header: 'URL', key: 'url', width: 200 },
        ],
        data.rankings.map((rank: any) => ({
          keyword: rank.keyword || '',
          position: rank.position || rank.current_position || 'N/A',
          change: rank.change || rank.position_change || 0,
          url: rank.url || rank.landing_page || '',
        }))
      );
    }

    if (data.chart) {
      generator.addPageBreak();
      generator.addSimpleChart(data.chart);
    }
  }

  /**
   * Add analytics data to PDF
   */
  private addAnalyticsToPdf(generator: PdfGenerator, data: any): void {
    generator.addHeading('Analytics Report', 1);

    if (data.summary) {
      generator.addHeading('Summary', 2);
      generator.addKeyValuePairs(data.summary);
    }

    if (data.tables) {
      data.tables.forEach((table: any) => {
        generator.addHeading(table.title, 2);
        generator.addTable(table.columns, table.data);
      });
    }

    if (data.charts) {
      generator.addPageBreak();
      data.charts.forEach((chart: any) => {
        generator.addSimpleChart(chart);
      });
    }
  }

  /**
   * Add custom data to PDF
   */
  private addCustomDataToPdf(generator: PdfGenerator, data: any): void {
    if (data.heading) {
      generator.addHeading(data.heading, 1);
    }

    if (data.paragraphs) {
      data.paragraphs.forEach((p: string) => generator.addParagraph(p));
    }

    if (data.keyValues) {
      generator.addKeyValuePairs(data.keyValues);
    }

    if (data.tables) {
      data.tables.forEach((table: any) => {
        if (table.title) {
          generator.addHeading(table.title, 2);
        }
        generator.addTable(table.columns, table.data);
      });
    }

    if (data.charts) {
      data.charts.forEach((chart: any) => {
        generator.addSimpleChart(chart);
      });
    }
  }

  /**
   * Add keywords data to Excel
   */
  private addKeywordsToExcel(generator: ExcelGenerator, data: any): void {
    if (data.keywords && data.keywords.length > 0) {
      generator.addSheet({
        name: 'Keywords',
        columns: [
          { header: 'Keyword', key: 'keyword', width: 30 },
          { header: 'Search Volume', key: 'searchVolume', width: 15 },
          { header: 'Difficulty', key: 'difficulty', width: 12 },
          { header: 'CPC', key: 'cpc', width: 10 },
          { header: 'Intent', key: 'intent', width: 15 },
          { header: 'Competition', key: 'competition', width: 15 },
        ],
        data: data.keywords.map((kw: any) => ({
          keyword: kw.keyword || kw.text || '',
          searchVolume: kw.searchVolume || kw.search_volume || 0,
          difficulty: kw.difficulty || 0,
          cpc: kw.cpc || 0,
          intent: kw.intent || kw.search_intent || 'N/A',
          competition: kw.competition || 'N/A',
        })),
      });

      // Add conditional formatting
      generator.addConditionalFormatting(
        'Keywords',
        'B',
        2,
        data.keywords.length + 1,
        'dataBar'
      );
      generator.addConditionalFormatting(
        'Keywords',
        'C',
        2,
        data.keywords.length + 1,
        'colorScale'
      );
    }

    if (data.chart) {
      generator.addChartSheet('Chart', data.chart);
    }
  }

  /**
   * Add rankings data to Excel
   */
  private addRankingsToExcel(generator: ExcelGenerator, data: any): void {
    if (data.rankings && data.rankings.length > 0) {
      generator.addSheet({
        name: 'Rankings',
        columns: [
          { header: 'Keyword', key: 'keyword', width: 30 },
          { header: 'Position', key: 'position', width: 12 },
          { header: 'Previous Position', key: 'previousPosition', width: 18 },
          { header: 'Change', key: 'change', width: 12 },
          { header: 'URL', key: 'url', width: 50 },
          { header: 'Search Volume', key: 'searchVolume', width: 15 },
        ],
        data: data.rankings.map((rank: any) => ({
          keyword: rank.keyword || '',
          position: rank.position || rank.current_position || 'N/A',
          previousPosition: rank.previousPosition || rank.previous_position || 'N/A',
          change: rank.change || rank.position_change || 0,
          url: rank.url || rank.landing_page || '',
          searchVolume: rank.searchVolume || rank.search_volume || 0,
        })),
      });

      // Add conditional formatting for position changes
      generator.addConditionalFormatting(
        'Rankings',
        'D',
        2,
        data.rankings.length + 1,
        'colorScale'
      );
    }

    if (data.chart) {
      generator.addChartSheet('Chart', data.chart);
    }
  }

  /**
   * Add analytics data to Excel
   */
  private addAnalyticsToExcel(generator: ExcelGenerator, data: any): void {
    if (data.tables) {
      data.tables.forEach((table: any) => {
        generator.addSheet({
          name: table.name || 'Data',
          columns: table.columns,
          data: table.data,
        });
      });
    }

    if (data.charts) {
      data.charts.forEach((chart: any, index: number) => {
        generator.addChartSheet(`Chart ${index + 1}`, chart);
      });
    }
  }

  /**
   * Add custom data to Excel
   */
  private addCustomDataToExcel(generator: ExcelGenerator, data: any): void {
    if (data.sheets) {
      data.sheets.forEach((sheet: any) => {
        generator.addSheet(sheet);
      });
    }

    if (data.charts) {
      data.charts.forEach((chart: any, index: number) => {
        generator.addChartSheet(chart.name || `Chart ${index + 1}`, chart);
      });
    }
  }
}
