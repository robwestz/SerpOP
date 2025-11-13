/**
 * BulkExporter Component
 * Comprehensive bulk data export interface
 */

'use client';

import React, { useState } from 'react';
import { Download, FileText, Calendar, Filter, Settings, CheckCircle } from 'lucide-react';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useBulkExport } from '../../hooks/use-bulk-export';
import type { BulkEntityType, FileFormat, ExportColumn, ExportFilters, ExportOptions } from '../../types';

interface BulkExporterProps {
  entityType: BulkEntityType;
  defaultFilters?: ExportFilters;
  onComplete?: () => void;
  onCancel?: () => void;
}

export const BulkExporter: React.FC<BulkExporterProps> = ({
  entityType,
  defaultFilters,
  onComplete,
  onCancel,
}) => {
  const {
    createSession,
    configureExport,
    startExport,
    quickExport,
    cancelExport,
    downloadExport,
    exportProgress,
    exportResult,
    availableColumns,
    isStarting,
    isCancelling,
    getProgressPercentage,
  } = useBulkExport({
    autoStartPolling: true,
    autoDownload: false,
    onSuccess: () => {
      onComplete?.();
    },
  });

  const [step, setStep] = useState<'configure' | 'progress'>('configure');
  const [selectedFormat, setSelectedFormat] = useState<FileFormat>(FileFormat.CSV);
  const [selectedColumns, setSelectedColumns] = useState<ExportColumn[]>([]);
  const [dateRange, setDateRange] = useState<{ from?: Date; to?: Date }>({});
  const [filters, setFilters] = useState<ExportFilters>(defaultFilters || {});
  const [options, setOptions] = useState<ExportOptions>({
    includeHeaders: true,
    includeMetadata: false,
    includeAnalytics: false,
    dateFormat: 'yyyy-MM-dd',
    encoding: 'utf-8',
  });

  // Initialize session
  React.useEffect(() => {
    createSession(entityType);
  }, [entityType, createSession]);

  // Initialize columns
  React.useEffect(() => {
    if (availableColumns && selectedColumns.length === 0) {
      setSelectedColumns(availableColumns);
    }
  }, [availableColumns, selectedColumns.length]);

  const handleToggleColumn = (field: string) => {
    setSelectedColumns((prev) =>
      prev.map((col) =>
        col.field === field ? { ...col, include: !col.include } : col
      )
    );
  };

  const handleSelectAllColumns = () => {
    setSelectedColumns((prev) => prev.map((col) => ({ ...col, include: true })));
  };

  const handleDeselectAllColumns = () => {
    setSelectedColumns((prev) => prev.map((col) => ({ ...col, include: false })));
  };

  const handleStartExport = () => {
    configureExport({
      entityType,
      format: selectedFormat,
      filters: {
        ...filters,
        dateRange: dateRange.from && dateRange.to ? dateRange : undefined,
      },
      columns: selectedColumns.filter((col) => col.include),
      options,
    });

    startExport({
      entityType,
      format: selectedFormat,
      filters: {
        ...filters,
        dateRange: dateRange.from && dateRange.to ? dateRange : undefined,
      },
      columns: selectedColumns.filter((col) => col.include),
      options,
    });

    setStep('progress');
  };

  const handleQuickExport = () => {
    quickExport({ entityType, format: selectedFormat, filters });
    setStep('progress');
  };

  // Render configuration step
  const renderConfiguration = () => {
    return (
      <div className="space-y-6">
        {/* Format Selection */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            <Label className="text-base font-semibold">Export Format</Label>
          </div>
          <RadioGroup
            value={selectedFormat}
            onValueChange={(value) => setSelectedFormat(value as FileFormat)}
          >
            <div className="grid grid-cols-3 gap-4">
              <div className="flex items-center space-x-2">
                <RadioGroupItem value={FileFormat.CSV} id="csv" />
                <Label htmlFor="csv" className="cursor-pointer">
                  CSV
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value={FileFormat.XLSX} id="xlsx" />
                <Label htmlFor="xlsx" className="cursor-pointer">
                  Excel (XLSX)
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value={FileFormat.JSON} id="json" />
                <Label htmlFor="json" className="cursor-pointer">
                  JSON
                </Label>
              </div>
            </div>
          </RadioGroup>
        </div>

        <Separator />

        {/* Date Range */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-primary" />
            <Label className="text-base font-semibold">Date Range (Optional)</Label>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className="justify-start text-left font-normal">
                  {dateRange.from ? format(dateRange.from, 'PPP') : 'From date'}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0">
                <CalendarComponent
                  mode="single"
                  selected={dateRange.from}
                  onSelect={(date) => setDateRange({ ...dateRange, from: date })}
                />
              </PopoverContent>
            </Popover>

            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className="justify-start text-left font-normal">
                  {dateRange.to ? format(dateRange.to, 'PPP') : 'To date'}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0">
                <CalendarComponent
                  mode="single"
                  selected={dateRange.to}
                  onSelect={(date) => setDateRange({ ...dateRange, to: date })}
                />
              </PopoverContent>
            </Popover>
          </div>
        </div>

        <Separator />

        {/* Column Selection */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Filter className="h-5 w-5 text-primary" />
              <Label className="text-base font-semibold">Select Columns</Label>
            </div>
            <div className="flex gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleSelectAllColumns}
              >
                Select All
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleDeselectAllColumns}
              >
                Deselect All
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 max-h-64 overflow-y-auto p-4 border rounded-lg">
            {selectedColumns.map((column) => (
              <div key={column.field} className="flex items-center space-x-2">
                <Checkbox
                  id={column.field}
                  checked={column.include}
                  onCheckedChange={() => handleToggleColumn(column.field)}
                />
                <Label
                  htmlFor={column.field}
                  className="text-sm cursor-pointer"
                >
                  {column.label}
                </Label>
              </div>
            ))}
          </div>

          <p className="text-sm text-muted-foreground">
            {selectedColumns.filter((c) => c.include).length} of{' '}
            {selectedColumns.length} columns selected
          </p>
        </div>

        <Separator />

        {/* Export Options */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Settings className="h-5 w-5 text-primary" />
            <Label className="text-base font-semibold">Options</Label>
          </div>

          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="includeHeaders"
                checked={options.includeHeaders}
                onCheckedChange={(checked) =>
                  setOptions({ ...options, includeHeaders: !!checked })
                }
              />
              <Label htmlFor="includeHeaders" className="cursor-pointer">
                Include column headers
              </Label>
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="includeMetadata"
                checked={options.includeMetadata}
                onCheckedChange={(checked) =>
                  setOptions({ ...options, includeMetadata: !!checked })
                }
              />
              <Label htmlFor="includeMetadata" className="cursor-pointer">
                Include metadata (timestamps, IDs)
              </Label>
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="includeAnalytics"
                checked={options.includeAnalytics}
                onCheckedChange={(checked) =>
                  setOptions({ ...options, includeAnalytics: !!checked })
                }
              />
              <Label htmlFor="includeAnalytics" className="cursor-pointer">
                Include analytics data
              </Label>
            </div>

            {selectedFormat === FileFormat.CSV && (
              <div className="space-y-2">
                <Label htmlFor="delimiter">CSV Delimiter</Label>
                <Select
                  value={options.delimiter || ','}
                  onValueChange={(value) =>
                    setOptions({ ...options, delimiter: value })
                  }
                >
                  <SelectTrigger id="delimiter">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value=",">Comma (,)</SelectItem>
                    <SelectItem value=";">Semicolon (;)</SelectItem>
                    <SelectItem value="\t">Tab</SelectItem>
                    <SelectItem value="|">Pipe (|)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="encoding">File Encoding</Label>
              <Select
                value={options.encoding}
                onValueChange={(value: any) =>
                  setOptions({ ...options, encoding: value })
                }
              >
                <SelectTrigger id="encoding">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="utf-8">UTF-8</SelectItem>
                  <SelectItem value="utf-16">UTF-16</SelectItem>
                  <SelectItem value="ascii">ASCII</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-between pt-4">
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleQuickExport}>
              Quick Export
            </Button>
            <Button
              onClick={handleStartExport}
              disabled={selectedColumns.filter((c) => c.include).length === 0}
            >
              <Download className="h-4 w-4 mr-2" />
              Start Export
            </Button>
          </div>
        </div>
      </div>
    );
  };

  // Render progress step
  const renderProgress = () => {
    return (
      <div className="space-y-6">
        {exportProgress && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">
                  {exportProgress.status === 'completed'
                    ? 'Export Completed'
                    : 'Exporting Data...'}
                </CardTitle>
                <Badge
                  variant={
                    exportProgress.status === 'completed'
                      ? 'default'
                      : exportProgress.status === 'failed'
                      ? 'destructive'
                      : 'secondary'
                  }
                >
                  {exportProgress.status}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span>Progress</span>
                  <span>{getProgressPercentage()}%</span>
                </div>
                <Progress value={getProgressPercentage()} />
                <p className="text-xs text-muted-foreground mt-1">
                  {exportProgress.processedRows} of {exportProgress.totalRows} rows
                  processed
                </p>
              </div>

              {exportProgress.speed && (
                <div className="text-sm text-muted-foreground">
                  Speed: {exportProgress.speed.toFixed(0)} rows/second
                </div>
              )}

              {exportProgress.estimatedTimeRemaining && (
                <div className="text-sm text-muted-foreground">
                  Estimated time remaining:{' '}
                  {Math.ceil(exportProgress.estimatedTimeRemaining / 60)} minutes
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {exportProgress?.status !== 'completed' &&
          exportProgress?.status !== 'failed' && (
            <Button
              variant="destructive"
              onClick={() => cancelExport()}
              disabled={isCancelling}
            >
              {isCancelling ? 'Cancelling...' : 'Cancel Export'}
            </Button>
          )}

        {exportResult && (
          <>
            <Alert>
              <CheckCircle className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-600">
                Export completed successfully!
              </AlertDescription>
            </Alert>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Export Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm">File Name:</span>
                  <span className="text-sm font-medium">{exportResult.fileName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Format:</span>
                  <span className="text-sm font-medium uppercase">
                    {exportResult.format}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Total Rows:</span>
                  <span className="text-sm font-medium">{exportResult.totalRows}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">File Size:</span>
                  <span className="text-sm font-medium">
                    {(exportResult.fileSize / 1024 / 1024).toFixed(2)} MB
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Duration:</span>
                  <span className="text-sm font-medium">
                    {exportResult.duration.toFixed(1)}s
                  </span>
                </div>
              </CardContent>
            </Card>

            <div className="flex gap-2">
              <Button onClick={() => downloadExport(exportResult.fileName)} className="flex-1">
                <Download className="h-4 w-4 mr-2" />
                Download File
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setStep('configure');
                }}
              >
                New Export
              </Button>
            </div>
          </>
        )}
      </div>
    );
  };

  return (
    <Card className="w-full max-w-3xl mx-auto">
      <CardHeader>
        <CardTitle>Bulk Export</CardTitle>
        <CardDescription>
          Export {entityType} data in your preferred format
        </CardDescription>
      </CardHeader>
      <CardContent>
        {step === 'configure' ? renderConfiguration() : renderProgress()}
      </CardContent>
    </Card>
  );
};

export default BulkExporter;
