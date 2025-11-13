/**
 * ExportManager Component - Multi-format export with options
 */

'use client';

import React, { useState } from 'react';
import { X, Download, FileText, Table, FileJson } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/components/ui/use-toast';
import { useExportReport } from '../../hooks/use-viewer';
import type { ExportOptions } from '../../types';

interface ExportManagerProps {
  reportId: string;
  reportName: string;
  onClose?: () => void;
}

const FORMAT_OPTIONS = [
  { value: 'pdf', label: 'PDF Document', icon: FileText },
  { value: 'csv', label: 'CSV File', icon: Table },
  { value: 'excel', label: 'Excel Workbook', icon: Table },
  { value: 'json', label: 'JSON Data', icon: FileJson },
];

export function ExportManager({ reportId, reportName, onClose }: ExportManagerProps) {
  const { toast } = useToast();
  const { exportReport } = useExportReport();
  const [isExporting, setIsExporting] = useState(false);
  const [options, setOptions] = useState<ExportOptions>({
    format: 'pdf',
    orientation: 'portrait',
    pageSize: 'a4',
    includeCharts: true,
    quality: 'high',
  });

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const blob = await exportReport(reportId, options);

      // Create download link
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${reportName}.${options.format}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast({
        title: 'Export successful',
        description: `Report exported as ${options.format.toUpperCase()}`,
      });

      onClose?.();
    } catch (error) {
      toast({
        title: 'Export failed',
        description: error instanceof Error ? error.message : 'Failed to export report',
        variant: 'destructive',
      });
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm">
      <div className="fixed inset-y-0 right-0 w-[500px] bg-background shadow-lg border-l">
        <div className="flex flex-col h-full">
          <div className="flex items-center justify-between px-6 py-4 border-b">
            <h2 className="text-lg font-semibold">Export Report</h2>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            <div>
              <Label>Export Format</Label>
              <RadioGroup
                value={options.format}
                onValueChange={(value: any) => setOptions({ ...options, format: value })}
                className="grid grid-cols-2 gap-4 mt-3"
              >
                {FORMAT_OPTIONS.map((format) => (
                  <Card
                    key={format.value}
                    className={cn(
                      'p-4 cursor-pointer hover:bg-accent',
                      options.format === format.value && 'border-primary bg-accent'
                    )}
                    onClick={() => setOptions({ ...options, format: format.value as any })}
                  >
                    <RadioGroupItem value={format.value} id={format.value} className="sr-only" />
                    <label htmlFor={format.value} className="cursor-pointer">
                      <format.icon className="h-8 w-8 mb-2" />
                      <p className="font-medium">{format.label}</p>
                    </label>
                  </Card>
                ))}
              </RadioGroup>
            </div>

            {options.format === 'pdf' && (
              <>
                <div>
                  <Label>Page Orientation</Label>
                  <Select
                    value={options.orientation}
                    onValueChange={(v: any) => setOptions({ ...options, orientation: v })}
                  >
                    <SelectTrigger className="mt-2">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="portrait">Portrait</SelectItem>
                      <SelectItem value="landscape">Landscape</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Page Size</Label>
                  <Select
                    value={options.pageSize}
                    onValueChange={(v: any) => setOptions({ ...options, pageSize: v })}
                  >
                    <SelectTrigger className="mt-2">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="a4">A4</SelectItem>
                      <SelectItem value="letter">Letter</SelectItem>
                      <SelectItem value="legal">Legal</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Quality</Label>
                  <Select
                    value={options.quality}
                    onValueChange={(v: any) => setOptions({ ...options, quality: v })}
                  >
                    <SelectTrigger className="mt-2">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low (Smaller file)</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High (Larger file)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center justify-between">
                  <Label>Include Charts</Label>
                  <Switch
                    checked={options.includeCharts}
                    onCheckedChange={(checked) =>
                      setOptions({ ...options, includeCharts: checked })
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <Label>Compress File</Label>
                  <Switch
                    checked={options.compress}
                    onCheckedChange={(checked) =>
                      setOptions({ ...options, compress: checked })
                    }
                  />
                </div>
              </>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 px-6 py-4 border-t">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={handleExport} disabled={isExporting}>
              <Download className="h-4 w-4 mr-2" />
              {isExporting ? 'Exporting...' : 'Export'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function cn(...classes: any[]) {
  return classes.filter(Boolean).join(' ');
}
