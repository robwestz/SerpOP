import ExcelJS from 'exceljs';

export interface ExcelGeneratorOptions {
  title: string;
  author?: string;
  subject?: string;
  keywords?: string[];
}

export interface ExcelSheetData {
  name: string;
  columns: ExcelColumn[];
  data: any[];
}

export interface ExcelColumn {
  header: string;
  key: string;
  width?: number;
  style?: Partial<ExcelJS.Style>;
}

export interface ExcelChartData {
  title: string;
  labels: string[];
  values: number[];
}

/**
 * Excel Generator Service
 * Generates professional Excel reports using ExcelJS
 */
export class ExcelGenerator {
  private workbook: ExcelJS.Workbook;

  constructor(options: ExcelGeneratorOptions) {
    this.workbook = new ExcelJS.Workbook();

    // Set workbook properties
    this.workbook.creator = options.author || 'SEO Intelligence Platform';
    this.workbook.lastModifiedBy = options.author || 'SEO Intelligence Platform';
    this.workbook.created = new Date();
    this.workbook.modified = new Date();
    this.workbook.properties.date1904 = true;

    // Set metadata
    if (options.title) {
      this.workbook.title = options.title;
    }
    if (options.subject) {
      this.workbook.subject = options.subject;
    }
    if (options.keywords) {
      this.workbook.keywords = options.keywords.join(', ');
    }
  }

  /**
   * Add a worksheet with data
   */
  addSheet(sheetData: ExcelSheetData): this {
    const sheet = this.workbook.addWorksheet(sheetData.name, {
      views: [{ state: 'frozen', xSplit: 0, ySplit: 1 }], // Freeze header row
    });

    // Define columns
    sheet.columns = sheetData.columns.map((col) => ({
      header: col.header,
      key: col.key,
      width: col.width || 15,
      style: col.style || {},
    }));

    // Style header row
    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true, size: 12, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4472C4' }, // Blue background
    };
    headerRow.alignment = { vertical: 'middle', horizontal: 'left' };
    headerRow.height = 25;

    // Add borders to header
    headerRow.eachCell((cell) => {
      cell.border = {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' },
      };
    });

    // Add data rows
    sheetData.data.forEach((row, index) => {
      const excelRow = sheet.addRow(row);

      // Alternate row colors
      if (index % 2 === 0) {
        excelRow.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFF2F2F2' }, // Light gray
        };
      }

      // Add borders
      excelRow.eachCell((cell) => {
        cell.border = {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' },
        };
      });

      // Default alignment
      excelRow.alignment = { vertical: 'middle', horizontal: 'left' };
    });

    // Auto-filter
    sheet.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: 1, column: sheetData.columns.length },
    };

    return this;
  }

  /**
   * Add a summary sheet with key-value pairs
   */
  addSummarySheet(name: string, summary: Record<string, string | number>): this {
    const sheet = this.workbook.addWorksheet(name);

    // Set column widths
    sheet.getColumn(1).width = 30; // Key column
    sheet.getColumn(2).width = 40; // Value column

    // Add title
    sheet.mergeCells('A1:B1');
    const titleCell = sheet.getCell('A1');
    titleCell.value = name;
    titleCell.font = { bold: true, size: 16 };
    titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
    titleCell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4472C4' },
    };
    titleCell.font.color = { argb: 'FFFFFFFF' };
    sheet.getRow(1).height = 30;

    // Add empty row
    sheet.addRow([]);

    // Add key-value pairs
    Object.entries(summary).forEach(([key, value]) => {
      const row = sheet.addRow([key, value]);

      // Style key cell
      row.getCell(1).font = { bold: true };
      row.getCell(1).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFE7E6E6' },
      };

      // Add borders
      row.eachCell((cell) => {
        cell.border = {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' },
        };
      });
    });

    return this;
  }

  /**
   * Add a chart sheet (data visualization)
   */
  addChartSheet(name: string, chartData: ExcelChartData): this {
    const sheet = this.workbook.addWorksheet(name);

    // Add title
    sheet.mergeCells('A1:C1');
    const titleCell = sheet.getCell('A1');
    titleCell.value = chartData.title;
    titleCell.font = { bold: true, size: 14 };
    titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
    sheet.getRow(1).height = 25;

    // Add headers
    sheet.getCell('A3').value = 'Label';
    sheet.getCell('B3').value = 'Value';
    sheet.getCell('C3').value = 'Percentage';

    const headerRow = sheet.getRow(3);
    headerRow.font = { bold: true };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4472C4' },
    };
    headerRow.font.color = { argb: 'FFFFFFFF' };

    // Calculate total for percentages
    const total = chartData.values.reduce((sum, val) => sum + val, 0);

    // Add data
    chartData.labels.forEach((label, index) => {
      const value = chartData.values[index];
      const percentage = total > 0 ? (value / total) * 100 : 0;

      const row = sheet.addRow([label, value, `${percentage.toFixed(2)}%`]);

      // Alternate row colors
      if (index % 2 === 0) {
        row.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFF2F2F2' },
        };
      }

      // Add borders
      row.eachCell((cell) => {
        cell.border = {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' },
        };
      });
    });

    // Set column widths
    sheet.getColumn('A').width = 30;
    sheet.getColumn('B').width = 15;
    sheet.getColumn('C').width = 15;

    // Format value column as number
    sheet.getColumn('B').numFmt = '#,##0';

    return this;
  }

  /**
   * Add conditional formatting to a column (e.g., color scale)
   */
  addConditionalFormatting(
    sheetName: string,
    column: string,
    startRow: number,
    endRow: number,
    type: 'colorScale' | 'dataBar' = 'colorScale'
  ): this {
    const sheet = this.workbook.getWorksheet(sheetName);
    if (!sheet) return this;

    if (type === 'colorScale') {
      sheet.addConditionalFormatting({
        ref: `${column}${startRow}:${column}${endRow}`,
        rules: [
          {
            type: 'colorScale',
            cfvo: [
              { type: 'min' },
              { type: 'percentile', value: 50 },
              { type: 'max' },
            ],
            color: [
              { argb: 'FFF8696B' }, // Red
              { argb: 'FFFFEB84' }, // Yellow
              { argb: 'FF63BE7B' }, // Green
            ],
          },
        ],
      });
    } else if (type === 'dataBar') {
      sheet.addConditionalFormatting({
        ref: `${column}${startRow}:${column}${endRow}`,
        rules: [
          {
            type: 'dataBar',
            cfvo: [{ type: 'min' }, { type: 'max' }],
            color: { argb: 'FF638EC6' }, // Blue
          },
        ],
      });
    }

    return this;
  }

  /**
   * Generate Excel file and return as Buffer
   */
  async generate(): Promise<Buffer> {
    return await this.workbook.xlsx.writeBuffer() as Buffer;
  }

  /**
   * Get the workbook instance for advanced operations
   */
  getWorkbook(): ExcelJS.Workbook {
    return this.workbook;
  }
}
