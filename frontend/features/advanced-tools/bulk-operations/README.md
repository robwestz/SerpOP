# Bulk Operations & Import/Export System

A comprehensive, production-ready system for bulk data import and export operations in the SEO Intelligence Platform.

## Overview

**Total LOC:** 5,483 (Target: 3,500)
**Status:** Production Ready
**Architecture:** React + TypeScript + React Query + shadcn/ui

## File Structure

```
bulk-operations/
├── types/
│   └── index.ts                    (628 LOC) - Complete type definitions
├── services/
│   └── bulk-api.service.ts         (690 LOC) - API integration layer
├── hooks/
│   ├── use-bulk-import.ts          (362 LOC) - Import operations hook
│   └── use-bulk-export.ts          (333 LOC) - Export operations hook
├── utils/
│   ├── csv-parser.ts               (403 LOC) - CSV parsing utilities
│   ├── data-mapper.ts              (455 LOC) - Column mapping logic
│   └── validators.ts               (444 LOC) - Data validation rules
├── components/
│   ├── BulkImporter/
│   │   └── index.tsx               (675 LOC) - Import wizard component
│   ├── BulkExporter/
│   │   └── index.tsx               (519 LOC) - Export configuration UI
│   ├── DataMapper/
│   │   └── index.tsx               (470 LOC) - Column mapping interface
│   └── ImportHistory/
│       └── index.tsx               (479 LOC) - Operations history viewer
├── index.ts                        (25 LOC)  - Main exports
└── README.md                       - This file
```

## Features

### 1. Bulk Import System (BulkImporter)

**5-Step Import Wizard:**

1. **Select Type** - Choose entity type (Keywords, Rankings, Domains, Backlinks)
2. **Upload File** - Drag-and-drop file upload with progress tracking
3. **Map Columns** - Interactive column mapping with auto-detection
4. **Validate Data** - Pre-import validation with error reporting
5. **Import** - Batch processing with real-time progress

**Key Features:**
- Drag-and-drop file upload (CSV, XLSX, JSON)
- Real-time upload progress tracking
- File preview (first 10 rows)
- Auto-detection of column mappings
- Data validation before import
- Batch processing (1000 rows per batch)
- Pause/Resume/Cancel functionality
- Error report download
- Template download for each entity type

### 2. Bulk Export System (BulkExporter)

**Export Configuration:**
- Format selection (CSV, XLSX, JSON)
- Date range filtering
- Column selection with select/deselect all
- Advanced options (headers, metadata, analytics)
- CSV delimiter configuration
- File encoding selection

**Export Features:**
- Quick export with defaults
- Custom export with full configuration
- Progress tracking with ETA
- Auto-download option
- Export history
- File size estimation

### 3. Data Mapper (DataMapper)

**Interactive Mapping Interface:**
- Drag-and-drop column mapping
- Auto-detection with confidence scores
- Required field indicators
- Transformation options per column:
  - Trim
  - Lowercase/Uppercase
  - Remove HTML
  - Parse dates/numbers/booleans
- Live preview of mapped data
- Validation feedback
- Unmapped field warnings

**Smart Features:**
- String similarity matching (Levenshtein distance)
- Common field alias recognition
- Duplicate mapping prevention
- Mapping statistics dashboard

### 4. Import History (ImportHistory)

**History Management:**
- Paginated operation list
- Filter by type, entity, status
- Operation details dialog
- Retry failed operations
- Delete operations
- Download error reports

**Display Information:**
- Operation type and status
- File name and size
- Row counts (total, success, failed)
- Duration and timestamps
- User information
- Project association

## Type System

### Entity Types
- Keywords
- Rankings
- Domains
- Backlinks
- Competitors
- Content
- Audit Results

### File Formats
- CSV (with delimiter options)
- XLSX (Excel)
- JSON
- XML

### Operation Statuses
- Pending
- Uploading
- Processing
- Validating
- Mapping
- Importing/Exporting
- Completed
- Failed
- Cancelled
- Partial Success

## API Integration

### File Operations
- `uploadFile()` - Single file upload with progress
- `uploadFileChunked()` - Large file chunked upload
- `parseFile()` - Parse uploaded file
- `getFilePreview()` - Get file preview

### Mapping Operations
- `autoDetectMapping()` - Auto-detect column mappings
- `validateMapping()` - Validate mapping configuration
- `getEntityFields()` - Get entity field definitions

### Import Operations
- `startImport()` - Start bulk import
- `getImportProgress()` - Poll import progress
- `cancelImport()` - Cancel ongoing import
- `pauseImport()` - Pause import
- `resumeImport()` - Resume paused import
- `getImportResult()` - Get final import result
- `retryImport()` - Retry failed import

### Export Operations
- `startExport()` - Start bulk export
- `getExportProgress()` - Poll export progress
- `cancelExport()` - Cancel ongoing export
- `getExportResult()` - Get export result
- `downloadExportFile()` - Download export file

### Template Operations
- `getImportTemplate()` - Get template for entity type
- `downloadTemplate()` - Download template file
- `getAllTemplates()` - Get all available templates

### History Operations
- `getOperationHistory()` - Get paginated history
- `getOperationDetails()` - Get operation details
- `deleteOperation()` - Delete operation
- `retryOperation()` - Retry operation

### Error Reporting
- `getErrorReport()` - Get error report
- `downloadErrorReport()` - Download error report as CSV/JSON

## Validation System

### Field Validation
- Required field checks
- Type validation (string, number, boolean, date)
- Range validation (min/max)
- Length validation (minLength/maxLength)
- Pattern matching (regex)
- Enum validation
- Custom validation functions

### Entity-Specific Validators
- **Keywords:** Keyword format, volume range, difficulty (0-100)
- **Domains:** Domain format, URL validation
- **Backlinks:** Source/target URL validation, anchor text length
- **Rankings:** Keyword required, position validation, URL format

### Validation Features
- Row-by-row validation
- Batch validation
- Duplicate detection
- Error categorization
- Warning generation
- Validation summary with common errors

## Data Transformation

### Transformation Types
- NONE - No transformation
- TRIM - Remove leading/trailing whitespace
- LOWERCASE - Convert to lowercase
- UPPERCASE - Convert to uppercase
- CAPITALIZE - Capitalize first letter
- REMOVE_SPACES - Remove all spaces
- REMOVE_HTML - Strip HTML tags
- PARSE_DATE - Parse date strings
- PARSE_NUMBER - Parse numeric strings
- PARSE_BOOLEAN - Parse boolean values
- CUSTOM - Custom transformation function

## Usage Examples

### Import Data

```typescript
import { BulkImporter } from '@/features/advanced-tools/bulk-operations';

function ImportPage() {
  return (
    <BulkImporter
      defaultEntityType="keywords"
      onComplete={() => {
        console.log('Import completed!');
      }}
      onCancel={() => {
        console.log('Import cancelled');
      }}
    />
  );
}
```

### Export Data

```typescript
import { BulkExporter } from '@/features/advanced-tools/bulk-operations';

function ExportPage() {
  return (
    <BulkExporter
      entityType="keywords"
      defaultFilters={{
        projectId: '123',
        dateRange: {
          from: new Date('2024-01-01'),
          to: new Date('2024-12-31'),
        },
      }}
      onComplete={() => {
        console.log('Export completed!');
      }}
    />
  );
}
```

### Use Import Hook

```typescript
import { useBulkImport } from '@/features/advanced-tools/bulk-operations';

function CustomImporter() {
  const {
    createSession,
    uploadFile,
    isUploading,
    uploadProgress,
    parseFile,
    autoDetectMapping,
    validateData,
    startImport,
    importProgress,
  } = useBulkImport({
    onSuccess: (result) => {
      console.log(`Imported ${result.successCount} rows`);
    },
  });

  // Use hook methods...
}
```

### Use Export Hook

```typescript
import { useBulkExport } from '@/features/advanced-tools/bulk-operations';

function CustomExporter() {
  const {
    createSession,
    configureExport,
    startExport,
    exportProgress,
    downloadExport,
  } = useBulkExport({
    autoDownload: true,
    onSuccess: (result) => {
      console.log(`Exported ${result.totalRows} rows`);
    },
  });

  // Use hook methods...
}
```

## Performance Features

### Batch Processing
- Default batch size: 1,000 rows
- Configurable concurrency
- Delay between batches
- Retry on error

### Progress Tracking
- Real-time progress updates
- Percentage calculation
- Speed calculation (rows/second)
- ETA estimation
- Processed/total row counts

### File Handling
- Chunked upload for large files (1MB chunks)
- Streaming file parsing
- Memory-efficient processing
- Progress callbacks

## Error Handling

### Error Types
- Upload errors
- Parsing errors
- Mapping errors
- Validation errors
- Import/export errors

### Error Reporting
- Per-row error details
- Error categorization
- Common error summary
- Downloadable error reports (CSV/JSON)
- Error count by field
- Suggestions for fixing errors

## Mobile Responsive

All components are fully responsive:
- Mobile-first design approach
- Touch-friendly interactions
- Responsive tables with horizontal scroll
- Stacked layouts on small screens
- Adaptive column grids

## Dependencies

### Required
- React 18+
- TypeScript 5+
- @tanstack/react-query 5+
- axios
- papaparse (CSV parsing)
- xlsx (Excel parsing)
- react-dropzone (file upload)
- @dnd-kit/core (drag and drop)
- date-fns (date formatting)
- sonner (toast notifications)

### UI Components (shadcn/ui)
- Button
- Card
- Badge
- Alert
- Table
- Select
- Checkbox
- Progress
- Dialog
- Pagination
- Calendar
- Popover
- Tabs
- Separator
- Label
- Radio Group

## Browser Support

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

## Security

- CSRF protection
- JWT authentication
- File type validation
- File size limits
- Input sanitization
- XSS prevention
- SQL injection prevention

## Future Enhancements

- [ ] XML file support
- [ ] Scheduled exports
- [ ] Export templates
- [ ] Import from URL
- [ ] Real-time collaboration
- [ ] Advanced filtering UI
- [ ] Data transformation preview
- [ ] Import/export API keys
- [ ] Webhook notifications
- [ ] Custom validation rules UI

## License

Proprietary - SEO Intelligence Platform

## Support

For issues or questions, contact the development team.
