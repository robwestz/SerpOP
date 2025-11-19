import PDFDocument from 'pdfkit';
import { Readable } from 'stream';

export interface PdfGeneratorOptions {
  title: string;
  author?: string;
  subject?: string;
  keywords?: string[];
}

export interface TableColumn {
  header: string;
  key: string;
  width?: number;
  align?: 'left' | 'center' | 'right';
}

export interface ChartData {
  labels: string[];
  values: number[];
  title: string;
}

/**
 * PDF Generator Service
 * Generates professional PDF reports using PDFKit
 */
export class PdfGenerator {
  private doc: PDFKit.PDFDocument;
  private currentY: number;
  private readonly pageMargin = 50;
  private readonly pageWidth: number;
  private readonly pageHeight: number;

  constructor(options: PdfGeneratorOptions) {
    this.doc = new PDFDocument({
      size: 'A4',
      margins: {
        top: this.pageMargin,
        bottom: this.pageMargin,
        left: this.pageMargin,
        right: this.pageMargin,
      },
      info: {
        Title: options.title,
        Author: options.author || 'SEO Intelligence Platform',
        Subject: options.subject || options.title,
        Keywords: options.keywords?.join(', ') || '',
        Creator: 'SEO Intelligence Platform',
      },
    });

    this.pageWidth = this.doc.page.width - 2 * this.pageMargin;
    this.pageHeight = this.doc.page.height - 2 * this.pageMargin;
    this.currentY = this.pageMargin;
  }

  /**
   * Add title to PDF
   */
  addTitle(title: string): this {
    this.checkPageBreak(60);

    this.doc
      .fontSize(24)
      .font('Helvetica-Bold')
      .text(title, this.pageMargin, this.currentY, {
        width: this.pageWidth,
        align: 'left',
      });

    this.currentY += 40;
    this.addHorizontalLine();
    return this;
  }

  /**
   * Add heading to PDF
   */
  addHeading(text: string, level: 1 | 2 | 3 = 2): this {
    this.checkPageBreak(40);

    const fontSize = level === 1 ? 18 : level === 2 ? 14 : 12;
    const spacing = level === 1 ? 30 : level === 2 ? 20 : 15;

    this.doc
      .fontSize(fontSize)
      .font('Helvetica-Bold')
      .text(text, this.pageMargin, this.currentY, {
        width: this.pageWidth,
      });

    this.currentY += spacing;
    return this;
  }

  /**
   * Add paragraph text
   */
  addParagraph(text: string): this {
    this.checkPageBreak(50);

    this.doc
      .fontSize(10)
      .font('Helvetica')
      .text(text, this.pageMargin, this.currentY, {
        width: this.pageWidth,
        align: 'left',
        lineGap: 3,
      });

    this.currentY = this.doc.y + 15;
    return this;
  }

  /**
   * Add horizontal line
   */
  addHorizontalLine(): this {
    this.doc
      .strokeColor('#cccccc')
      .lineWidth(1)
      .moveTo(this.pageMargin, this.currentY)
      .lineTo(this.doc.page.width - this.pageMargin, this.currentY)
      .stroke();

    this.currentY += 15;
    return this;
  }

  /**
   * Add table to PDF
   */
  addTable(columns: TableColumn[], data: any[]): this {
    if (data.length === 0) {
      return this.addParagraph('No data available');
    }

    // Calculate column widths
    const totalWidth = this.pageWidth;
    const autoWidthColumns = columns.filter((col) => !col.width);
    const fixedWidth = columns
      .filter((col) => col.width)
      .reduce((sum, col) => sum + (col.width || 0), 0);
    const autoWidth =
      autoWidthColumns.length > 0
        ? (totalWidth - fixedWidth) / autoWidthColumns.length
        : 0;

    columns.forEach((col) => {
      if (!col.width) col.width = autoWidth;
    });

    // Draw header
    this.checkPageBreak(30 + data.length * 25);

    let x = this.pageMargin;
    const headerY = this.currentY;

    // Header background
    this.doc
      .rect(this.pageMargin, headerY, totalWidth, 25)
      .fillColor('#f3f4f6')
      .fill();

    // Header text
    columns.forEach((col) => {
      this.doc
        .fillColor('#000000')
        .fontSize(9)
        .font('Helvetica-Bold')
        .text(col.header, x + 5, headerY + 8, {
          width: (col.width || 0) - 10,
          align: col.align || 'left',
        });
      x += col.width || 0;
    });

    this.currentY += 25;

    // Draw rows
    data.forEach((row, rowIndex) => {
      this.checkPageBreak(25);

      x = this.pageMargin;
      const rowY = this.currentY;

      // Alternate row colors
      if (rowIndex % 2 === 0) {
        this.doc
          .rect(this.pageMargin, rowY, totalWidth, 25)
          .fillColor('#f9fafb')
          .fill();
      }

      columns.forEach((col) => {
        const value = row[col.key] !== undefined ? String(row[col.key]) : '-';

        this.doc
          .fillColor('#000000')
          .fontSize(9)
          .font('Helvetica')
          .text(value, x + 5, rowY + 8, {
            width: (col.width || 0) - 10,
            align: col.align || 'left',
          });

        x += col.width || 0;
      });

      this.currentY += 25;
    });

    this.currentY += 10;
    return this;
  }

  /**
   * Add key-value pairs
   */
  addKeyValuePairs(pairs: Record<string, string | number>): this {
    Object.entries(pairs).forEach(([key, value]) => {
      this.checkPageBreak(20);

      this.doc
        .fontSize(10)
        .font('Helvetica-Bold')
        .text(`${key}:`, this.pageMargin, this.currentY, {
          width: 150,
          continued: true,
        })
        .font('Helvetica')
        .text(` ${value}`, {
          width: this.pageWidth - 150,
        });

      this.currentY += 18;
    });

    this.currentY += 10;
    return this;
  }

  /**
   * Add simple bar chart (text-based)
   */
  addSimpleChart(data: ChartData): this {
    this.addHeading(data.title, 3);
    this.checkPageBreak(data.values.length * 25 + 50);

    const maxValue = Math.max(...data.values);
    const chartWidth = this.pageWidth - 200;

    data.labels.forEach((label, index) => {
      const value = data.values[index];
      const barWidth = (value / maxValue) * chartWidth;

      // Label
      this.doc
        .fontSize(9)
        .font('Helvetica')
        .text(label, this.pageMargin, this.currentY, {
          width: 150,
        });

      // Bar
      const barY = this.currentY - 2;
      this.doc
        .rect(this.pageMargin + 160, barY, barWidth, 15)
        .fillColor('#3b82f6')
        .fill();

      // Value
      this.doc
        .fillColor('#000000')
        .fontSize(9)
        .text(
          String(value),
          this.pageMargin + 160 + barWidth + 10,
          this.currentY
        );

      this.currentY += 20;
    });

    this.currentY += 15;
    return this;
  }

  /**
   * Add page break
   */
  addPageBreak(): this {
    this.doc.addPage();
    this.currentY = this.pageMargin;
    return this;
  }

  /**
   * Check if page break is needed
   */
  private checkPageBreak(requiredSpace: number): void {
    if (this.currentY + requiredSpace > this.doc.page.height - this.pageMargin) {
      this.addPageBreak();
    }
  }

  /**
   * Add footer to all pages
   */
  addFooter(text: string): this {
    const pages = this.doc.bufferedPageRange();
    const footerY = this.doc.page.height - 40;

    for (let i = 0; i < pages.count; i++) {
      this.doc.switchToPage(i);

      this.doc
        .fontSize(8)
        .font('Helvetica')
        .fillColor('#666666')
        .text(
          text,
          this.pageMargin,
          footerY,
          {
            width: this.pageWidth - 100,
            align: 'left',
          }
        )
        .text(
          `Page ${i + 1} of ${pages.count}`,
          0,
          footerY,
          {
            width: this.doc.page.width - this.pageMargin,
            align: 'right',
          }
        );
    }

    return this;
  }

  /**
   * Generate PDF and return as Buffer
   */
  async generate(): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const chunks: Buffer[] = [];

      this.doc.on('data', (chunk) => chunks.push(chunk));
      this.doc.on('end', () => resolve(Buffer.concat(chunks)));
      this.doc.on('error', reject);

      this.doc.end();
    });
  }

  /**
   * Generate PDF and return as Stream
   */
  getStream(): Readable {
    this.doc.end();
    return this.doc as unknown as Readable;
  }
}
