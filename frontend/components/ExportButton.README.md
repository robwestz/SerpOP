# ExportButton Component

Professional export functionality for SEO Intelligence Platform with support for PDF and Excel formats.

## Features

- ✅ Export to PDF or Excel with one click
- ✅ Dropdown menu for format selection
- ✅ Loading states and error handling
- ✅ Toast notifications
- ✅ Customizable appearance
- ✅ Pre-configured buttons for common use cases
- ✅ TypeScript support

## Installation

The component is ready to use. Make sure you have the following dependencies:

```bash
# Backend
npm install pdfkit exceljs @types/pdfkit

# Frontend (already installed)
# - lucide-react
# - @/components/ui/button
# - @/components/ui/dropdown-menu
```

## Basic Usage

### Generic Export Button

```tsx
import { ExportButton } from '@/components/ExportButton';

function MyPage() {
  const data = {
    keywords: [
      { keyword: 'SEO', searchVolume: 12000, difficulty: 45 },
      { keyword: 'Marketing', searchVolume: 8500, difficulty: 52 },
    ],
  };

  return (
    <ExportButton
      type="keywords"
      data={data}
      title="Keywords Report"
      metadata={{
        project: 'My Project',
        dateRange: {
          from: new Date('2024-01-01'),
          to: new Date('2024-12-31'),
        },
      }}
    />
  );
}
```

### Pre-configured Buttons

```tsx
import {
  ExportKeywordsButton,
  ExportRankingsButton,
  ExportAnalyticsButton,
} from '@/components/ExportButton';

// Keywords Export
<ExportKeywordsButton
  keywords={keywords}
  title="Keywords Report"
  metadata={{ project: projectName }}
/>

// Rankings Export
<ExportRankingsButton
  rankings={rankings}
  title="Rankings Report"
  metadata={{ project: projectName }}
/>

// Analytics Export
<ExportAnalyticsButton
  analyticsData={analyticsData}
  title="Analytics Report"
  metadata={{ project: projectName }}
/>
```

## Integration Examples

### Keywords Page

```tsx
// app/dashboard/keywords/page.tsx
'use client';

import { ExportKeywordsButton } from '@/components/ExportButton';
import { useKeywords } from '@/hooks/useKeywords';

export default function KeywordsPage() {
  const { keywords, isLoading } = useKeywords();

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Keywords</h1>
        <ExportKeywordsButton
          keywords={keywords}
          title="Keywords Report"
          metadata={{
            project: 'My Project',
            dateRange: {
              from: new Date('2024-01-01'),
              to: new Date(),
            },
          }}
        />
      </div>

      {/* Keywords table */}
      <KeywordsTable data={keywords} loading={isLoading} />
    </div>
  );
}
```

### Rankings Page

```tsx
// app/dashboard/rankings/page.tsx
'use client';

import { ExportRankingsButton } from '@/components/ExportButton';
import { useRankings } from '@/hooks/useRankings';

export default function RankingsPage() {
  const { rankings, isLoading } = useRankings();

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Rankings</h1>
        <ExportRankingsButton
          rankings={rankings}
          title="Rankings Report"
          variant="default"
        />
      </div>

      {/* Rankings table */}
      <RankingsTable data={rankings} loading={isLoading} />
    </div>
  );
}
```

### Analytics Page

```tsx
// app/dashboard/analytics/page.tsx
'use client';

import { ExportAnalyticsButton } from '@/components/ExportButton';
import { useAnalytics } from '@/hooks/useAnalytics';

export default function AnalyticsPage() {
  const { data, isLoading } = useAnalytics();

  const analyticsData = {
    summary: {
      'Total Visits': data?.totalVisits || 0,
      'Total Revenue': `$${data?.totalRevenue || 0}`,
      'Conversion Rate': `${data?.conversionRate || 0}%`,
    },
    tables: [
      {
        name: 'Traffic Sources',
        columns: [
          { header: 'Source', key: 'source', width: 20 },
          { header: 'Visits', key: 'visits', width: 15 },
          { header: 'Conversions', key: 'conversions', width: 15 },
        ],
        data: data?.trafficSources || [],
      },
    ],
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Analytics</h1>
        <ExportAnalyticsButton
          analyticsData={analyticsData}
          title="Analytics Report"
          size="lg"
        />
      </div>

      {/* Analytics charts and tables */}
      <AnalyticsDashboard data={data} loading={isLoading} />
    </div>
  );
}
```

## API Props

### ExportButton

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `type` | `'keywords' \| 'rankings' \| 'analytics' \| 'custom'` | Required | Type of export |
| `data` | `any` | Required | Data to export |
| `title` | `string` | Required | Title for the exported file |
| `metadata` | `object` | Optional | Additional metadata (tenant, project, dateRange) |
| `variant` | `'default' \| 'outline' \| 'ghost' \| 'secondary'` | `'outline'` | Button appearance |
| `size` | `'default' \| 'sm' \| 'lg' \| 'icon'` | `'default'` | Button size |
| `className` | `string` | `''` | Additional CSS classes |
| `showFormatSelection` | `boolean` | `true` | Show format dropdown |
| `defaultFormat` | `'pdf' \| 'excel'` | `'pdf'` | Default format when dropdown is hidden |
| `onExportStart` | `() => void` | Optional | Callback when export starts |
| `onExportComplete` | `(format) => void` | Optional | Callback when export completes |
| `onExportError` | `(error) => void` | Optional | Callback when export fails |

## Data Formats

### Keywords Data

```ts
{
  keywords: Array<{
    keyword: string;
    searchVolume: number;
    difficulty: number;
    cpc?: number;
    intent?: string;
    competition?: string;
  }>;
  summary?: {
    total: number;
    avgSearchVolume: number;
    avgDifficulty: number;
    totalSearches: number;
  };
  chart?: {
    title: string;
    labels: string[];
    values: number[];
  };
}
```

### Rankings Data

```ts
{
  rankings: Array<{
    keyword: string;
    position: number;
    previousPosition?: number;
    change?: number;
    url: string;
    searchVolume?: number;
  }>;
  summary?: {
    total: number;
    avgPosition: number;
    top3: number;
    top10: number;
    improved: number;
    declined: number;
  };
}
```

### Analytics Data

```ts
{
  summary?: Record<string, string | number>;
  tables?: Array<{
    name: string;
    columns: Array<{
      header: string;
      key: string;
      width?: number;
    }>;
    data: any[];
  }>;
  charts?: Array<{
    title: string;
    labels: string[];
    values: number[];
  }>;
}
```

## Customization

### Single Format Button

```tsx
<ExportButton
  type="keywords"
  data={data}
  title="Keywords Report"
  showFormatSelection={false}
  defaultFormat="pdf"
  variant="default"
  size="lg"
/>
```

### Custom Styling

```tsx
<ExportButton
  type="keywords"
  data={data}
  title="Keywords Report"
  className="bg-blue-600 hover:bg-blue-700 text-white"
/>
```

### With Callbacks

```tsx
<ExportButton
  type="keywords"
  data={data}
  title="Keywords Report"
  onExportStart={() => console.log('Export started')}
  onExportComplete={(format) => {
    console.log(`Export completed: ${format}`);
    trackEvent('export_success', { format, type: 'keywords' });
  }}
  onExportError={(error) => {
    console.error('Export failed:', error);
    trackEvent('export_error', { error: error.message });
  }}
/>
```

## Testing

```tsx
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ExportButton } from './ExportButton';

describe('ExportButton', () => {
  it('renders export button', () => {
    render(
      <ExportButton
        type="keywords"
        data={{ keywords: [] }}
        title="Test Report"
      />
    );

    expect(screen.getByText('Export')).toBeInTheDocument();
  });

  it('handles export click', async () => {
    const onExportComplete = jest.fn();

    render(
      <ExportButton
        type="keywords"
        data={{ keywords: [] }}
        title="Test Report"
        onExportComplete={onExportComplete}
      />
    );

    fireEvent.click(screen.getByText('Export'));
    fireEvent.click(screen.getByText('Export as PDF'));

    await waitFor(() => {
      expect(onExportComplete).toHaveBeenCalledWith('pdf');
    });
  });
});
```

## Backend API

The ExportButton component calls the `/export` endpoint:

```
POST /api/export
Content-Type: application/json

{
  "format": "pdf" | "excel",
  "type": "keywords" | "rankings" | "analytics" | "custom",
  "title": "Report Title",
  "data": { ... },
  "metadata": {
    "tenant": "Organization Name",
    "project": "Project Name",
    "dateRange": {
      "from": "2024-01-01",
      "to": "2024-12-31"
    }
  }
}
```

Response: Binary file (PDF or Excel)

## Troubleshooting

### Export fails with 401 error
- Ensure user is authenticated (JwtAuthGuard is active)
- Check that JWT token is included in request headers

### PDF generation fails
- Verify that pdfkit is installed in backend
- Check that data structure matches expected format

### Excel generation fails
- Verify that exceljs is installed in backend
- Ensure column definitions match data keys

### Button doesn't show
- Check that all UI component dependencies are installed
- Verify that Button and DropdownMenu components exist

## License

Part of SEO Intelligence Platform - Internal use only
