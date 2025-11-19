/**
 * TableWidget Component
 * Pre-built widget for displaying data tables
 */

'use client';

import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { DashboardWidget } from '../types';
import { useWidgetData } from '../hooks/use-widgets';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { ArrowUp, ArrowDown, ChevronsUpDown } from 'lucide-react';

interface TableWidgetProps {
  dashboardId: string;
  widget: DashboardWidget;
  className?: string;
}

export const TableWidget: React.FC<TableWidgetProps> = ({
  dashboardId,
  widget,
  className,
}) => {
  const { data, isLoading } = useWidgetData(dashboardId, widget.id);
  const { displayOptions } = widget.config;

  const [sortColumn, setSortColumn] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  if (isLoading) {
    return (
      <Card className={cn('h-full', className)}>
        <CardContent className="flex items-center justify-center h-full">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </CardContent>
      </Card>
    );
  }

  const tableData = data?.data || {};
  const columns = tableData.columns || [];
  const rows = tableData.rows || [];

  const handleSort = (column: string) => {
    if (sortColumn === column) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(column);
      setSortDirection('asc');
    }
  };

  const sortedRows = React.useMemo(() => {
    if (!sortColumn) return rows;

    return [...rows].sort((a, b) => {
      const aValue = a[sortColumn];
      const bValue = b[sortColumn];

      if (typeof aValue === 'number' && typeof bValue === 'number') {
        return sortDirection === 'asc' ? aValue - bValue : bValue - aValue;
      }

      const aString = String(aValue || '').toLowerCase();
      const bString = String(bValue || '').toLowerCase();

      if (sortDirection === 'asc') {
        return aString.localeCompare(bString);
      } else {
        return bString.localeCompare(aString);
      }
    });
  }, [rows, sortColumn, sortDirection]);

  const displayedRows = displayOptions.limit
    ? sortedRows.slice(0, displayOptions.limit)
    : sortedRows;

  return (
    <Card className={cn('h-full flex flex-col', className)} style={widget.style}>
      {displayOptions.showTitle && (
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">{widget.title}</CardTitle>
        </CardHeader>
      )}
      <CardContent className="flex-1 overflow-auto p-0">
        {displayedRows.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                {columns.map((column: any) => (
                  <TableHead
                    key={column.key}
                    className="cursor-pointer hover:bg-gray-50"
                    onClick={() => handleSort(column.key)}
                  >
                    <div className="flex items-center gap-2">
                      {column.label}
                      {sortColumn === column.key ? (
                        sortDirection === 'asc' ? (
                          <ArrowUp className="h-3 w-3" />
                        ) : (
                          <ArrowDown className="h-3 w-3" />
                        )
                      ) : (
                        <ChevronsUpDown className="h-3 w-3 text-gray-400" />
                      )}
                    </div>
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {displayedRows.map((row: any, index: number) => (
                <TableRow key={index}>
                  {columns.map((column: any) => (
                    <TableCell key={column.key}>
                      {column.format
                        ? column.format(row[column.key])
                        : row[column.key]}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <div className="flex items-center justify-center h-full text-gray-400 p-8">
            <p className="text-sm">No data available</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default TableWidget;
