/**
 * InvoiceHistory Component
 * Display and manage invoice history with filtering and download
 */

'use client'

import React, { useState } from 'react'
import {
  Download,
  FileText,
  Calendar,
  DollarSign,
  Search,
  Filter,
  ExternalLink,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { TableSkeleton } from '@/components/ui/skeleton'
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination'
import { cn } from '@/lib/utils'
import {
  useInvoices,
  useDownloadInvoicePdf,
  formatInvoiceStatus,
  getInvoiceStatusColor,
  formatInvoiceAmount,
  formatInvoiceDate,
  isInvoiceOverdue,
  getDaysUntilDue,
  getInvoicePeriodDisplay,
} from '../../hooks/use-invoices'
import { Invoice, InvoiceStatus, InvoiceFilters } from '../../types'

// ============================================================================
// Invoice Details Dialog Component
// ============================================================================

interface InvoiceDetailsDialogProps {
  invoice: Invoice | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

const InvoiceDetailsDialog: React.FC<InvoiceDetailsDialogProps> = ({
  invoice,
  open,
  onOpenChange,
}) => {
  const downloadMutation = useDownloadInvoicePdf()

  if (!invoice) return null

  const handleDownload = () => {
    downloadMutation.mutate(invoice.id)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Invoice Details</DialogTitle>
          <DialogDescription>
            Invoice #{invoice.invoiceNumber}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Invoice Header */}
          <Card>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="text-base">
                    Invoice #{invoice.invoiceNumber}
                  </CardTitle>
                  <CardDescription className="mt-1">
                    {getInvoicePeriodDisplay(invoice)}
                  </CardDescription>
                </div>
                <Badge
                  variant={
                    invoice.status === InvoiceStatus.PAID
                      ? 'default'
                      : 'secondary'
                  }
                >
                  {formatInvoiceStatus(invoice.status)}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <Label className="text-muted-foreground">Issue Date</Label>
                  <p className="font-medium mt-1">
                    {formatInvoiceDate(invoice.created)}
                  </p>
                </div>
                {invoice.dueDate && (
                  <div>
                    <Label className="text-muted-foreground">Due Date</Label>
                    <p className="font-medium mt-1">
                      {formatInvoiceDate(invoice.dueDate)}
                    </p>
                  </div>
                )}
                {invoice.paidAt && (
                  <div>
                    <Label className="text-muted-foreground">Paid Date</Label>
                    <p className="font-medium mt-1">
                      {formatInvoiceDate(invoice.paidAt)}
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Line Items */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Line Items</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Description</TableHead>
                    <TableHead className="text-right">Quantity</TableHead>
                    <TableHead className="text-right">Unit Price</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invoice.lineItems.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{item.description}</p>
                          {item.period && (
                            <p className="text-xs text-muted-foreground mt-1">
                              {formatInvoiceDate(item.period.start)} -{' '}
                              {formatInvoiceDate(item.period.end)}
                            </p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        {item.quantity}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatInvoiceAmount(item.unitAmount, item.currency)}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {formatInvoiceAmount(item.amount, item.currency)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {/* Totals */}
              <div className="mt-6 space-y-2 border-t pt-4">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="font-medium">
                    {formatInvoiceAmount(invoice.subtotal, invoice.currency)}
                  </span>
                </div>
                {invoice.tax > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Tax</span>
                    <span className="font-medium">
                      {formatInvoiceAmount(invoice.tax, invoice.currency)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-lg font-bold pt-2 border-t">
                  <span>Total</span>
                  <span>
                    {formatInvoiceAmount(invoice.total, invoice.currency)}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="flex gap-3">
            {invoice.hostedInvoiceUrl && (
              <Button
                variant="outline"
                onClick={() => window.open(invoice.hostedInvoiceUrl, '_blank')}
                className="flex-1"
              >
                <ExternalLink className="w-4 h-4 mr-2" />
                View in Stripe
              </Button>
            )}
            <Button
              onClick={handleDownload}
              disabled={downloadMutation.isPending}
              className="flex-1"
            >
              <Download className="w-4 h-4 mr-2" />
              {downloadMutation.isPending ? 'Downloading...' : 'Download PDF'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// ============================================================================
// Invoice Row Component
// ============================================================================

interface InvoiceRowProps {
  invoice: Invoice
  onViewDetails: (invoice: Invoice) => void
}

const InvoiceRow: React.FC<InvoiceRowProps> = ({ invoice, onViewDetails }) => {
  const downloadMutation = useDownloadInvoicePdf()
  const overdue = isInvoiceOverdue(invoice)
  const daysUntilDue = getDaysUntilDue(invoice)

  const handleDownload = (e: React.MouseEvent) => {
    e.stopPropagation()
    downloadMutation.mutate(invoice.id)
  }

  return (
    <TableRow
      role="row"
      className="cursor-pointer hover:bg-muted/50"
      onClick={() => onViewDetails(invoice)}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onViewDetails(invoice);
        }
      }}
      aria-label={`Invoice ${invoice.invoiceNumber}`}
    >
      <TableCell role="cell">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-muted-foreground" aria-hidden="true" />
          <span className="font-medium">#{invoice.invoiceNumber}</span>
        </div>
      </TableCell>
      <TableCell role="cell">
        <div className="flex flex-col">
          <span>{formatInvoiceDate(invoice.created)}</span>
          {invoice.dueDate && (
            <span className="text-xs text-muted-foreground">
              Due: {formatInvoiceDate(invoice.dueDate)}
              {overdue && (
                <Badge variant="destructive" className="ml-2 text-xs" role="status" aria-label="Overdue invoice">
                  Overdue
                </Badge>
              )}
            </span>
          )}
        </div>
      </TableCell>
      <TableCell role="cell">
        <Badge
          variant={
            invoice.status === InvoiceStatus.PAID ? 'default' : 'secondary'
          }
          role="status"
          aria-label={`Invoice status: ${formatInvoiceStatus(invoice.status)}`}
        >
          {formatInvoiceStatus(invoice.status)}
        </Badge>
      </TableCell>
      <TableCell role="cell" className="text-right font-medium">
        {formatInvoiceAmount(invoice.total, invoice.currency)}
      </TableCell>
      <TableCell role="cell" className="text-right">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleDownload}
          disabled={downloadMutation.isPending}
          aria-label={`Download invoice ${invoice.invoiceNumber}`}
        >
          <Download className="w-4 h-4" aria-hidden="true" />
        </Button>
      </TableCell>
    </TableRow>
  )
}

// ============================================================================
// Filters Component
// ============================================================================

interface FiltersBarProps {
  filters: InvoiceFilters
  onFiltersChange: (filters: InvoiceFilters) => void
}

const FiltersBar: React.FC<FiltersBarProps> = ({
  filters,
  onFiltersChange,
}) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Filter className="w-4 h-4" />
          Filters
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 md:grid-cols-4">
          {/* Search */}
          <div className="space-y-2">
            <Label>Search</Label>
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Invoice number..."
                className="pl-8"
                value={filters.search || ''}
                onChange={(e) =>
                  onFiltersChange({ ...filters, search: e.target.value })
                }
              />
            </div>
          </div>

          {/* Status Filter */}
          <div className="space-y-2">
            <Label>Status</Label>
            <Select
              value={filters.status || 'all'}
              onValueChange={(value) =>
                onFiltersChange({
                  ...filters,
                  status: value === 'all' ? undefined : (value as InvoiceStatus),
                })
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value={InvoiceStatus.PAID}>Paid</SelectItem>
                <SelectItem value={InvoiceStatus.OPEN}>Open</SelectItem>
                <SelectItem value={InvoiceStatus.DRAFT}>Draft</SelectItem>
                <SelectItem value={InvoiceStatus.VOID}>Void</SelectItem>
                <SelectItem value={InvoiceStatus.UNCOLLECTIBLE}>
                  Uncollectible
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Date Range - Start */}
          <div className="space-y-2">
            <Label>From Date</Label>
            <Input
              type="date"
              value={
                filters.startDate
                  ? new Date(filters.startDate).toISOString().split('T')[0]
                  : ''
              }
              onChange={(e) =>
                onFiltersChange({
                  ...filters,
                  startDate: e.target.value
                    ? new Date(e.target.value)
                    : undefined,
                })
              }
            />
          </div>

          {/* Date Range - End */}
          <div className="space-y-2">
            <Label>To Date</Label>
            <Input
              type="date"
              value={
                filters.endDate
                  ? new Date(filters.endDate).toISOString().split('T')[0]
                  : ''
              }
              onChange={(e) =>
                onFiltersChange({
                  ...filters,
                  endDate: e.target.value
                    ? new Date(e.target.value)
                    : undefined,
                })
              }
            />
          </div>
        </div>

        {/* Clear Filters */}
        {Object.keys(filters).length > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => onFiltersChange({})}
            className="mt-4"
          >
            Clear Filters
          </Button>
        )}
      </CardContent>
    </Card>
  )
}

// ============================================================================
// Main InvoiceHistory Component
// ============================================================================

export interface InvoiceHistoryProps {
  className?: string
}

export const InvoiceHistory: React.FC<InvoiceHistoryProps> = ({
  className,
}) => {
  const [filters, setFilters] = useState<InvoiceFilters>({})
  const [page, setPage] = useState(1)
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null)
  const [showDetailsDialog, setShowDetailsDialog] = useState(false)

  const limit = 10

  const { data: invoicesData, isLoading } = useInvoices({
    filters,
    page,
    limit,
  })

  const invoices = invoicesData?.invoices || []
  const totalPages = invoicesData
    ? Math.ceil(invoicesData.total / limit)
    : 0

  const handleViewDetails = (invoice: Invoice) => {
    setSelectedInvoice(invoice)
    setShowDetailsDialog(true)
  }

  // Loading state
  if (isLoading) {
    return (
      <div className={cn('space-y-4', className)}>
        <div className="space-y-2">
          <div className="h-8 w-64 animate-pulse bg-gray-200 rounded" />
          <div className="h-4 w-48 animate-pulse bg-gray-200 rounded" />
        </div>
        <TableSkeleton rows={10} columns={5} showHeader={true} />
      </div>
    )
  }

  return (
    <div className={cn('space-y-6', className)}>
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold">Invoice History</h2>
        <p className="text-muted-foreground mt-1">
          View and download your invoices
        </p>
      </div>

      {/* Filters */}
      <FiltersBar filters={filters} onFiltersChange={setFilters} />

      {/* Invoices Table */}
      <Card>
        <CardContent className="p-0">
          {invoices.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12">
              <FileText className="w-12 h-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Invoices Found</h3>
              <p className="text-sm text-muted-foreground">
                {Object.keys(filters).length > 0
                  ? 'Try adjusting your filters'
                  : 'No invoices have been generated yet'}
              </p>
            </div>
          ) : (
            <>
              <Table role="table" aria-label="Invoice history">
                <TableHeader role="rowgroup">
                  <TableRow role="row">
                    <TableHead role="columnheader">Invoice</TableHead>
                    <TableHead role="columnheader">Date</TableHead>
                    <TableHead role="columnheader">Status</TableHead>
                    <TableHead role="columnheader" className="text-right">Amount</TableHead>
                    <TableHead role="columnheader" className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody role="rowgroup">
                  {invoices.map((invoice) => (
                    <InvoiceRow
                      key={invoice.id}
                      invoice={invoice}
                      onViewDetails={handleViewDetails}
                    />
                  ))}
                </TableBody>
              </Table>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="border-t p-4">
                  <Pagination>
                    <PaginationContent>
                      <PaginationItem>
                        <PaginationPrevious
                          onClick={() => setPage((p) => Math.max(1, p - 1))}
                          className={cn(
                            page === 1 && 'pointer-events-none opacity-50'
                          )}
                        />
                      </PaginationItem>
                      {Array.from({ length: totalPages }, (_, i) => i + 1)
                        .filter(
                          (p) =>
                            p === 1 ||
                            p === totalPages ||
                            (p >= page - 1 && p <= page + 1)
                        )
                        .map((p, idx, arr) => (
                          <React.Fragment key={p}>
                            {idx > 0 && arr[idx - 1] !== p - 1 && (
                              <PaginationItem>
                                <PaginationEllipsis />
                              </PaginationItem>
                            )}
                            <PaginationItem>
                              <PaginationLink
                                onClick={() => setPage(p)}
                                isActive={page === p}
                              >
                                {p}
                              </PaginationLink>
                            </PaginationItem>
                          </React.Fragment>
                        ))}
                      <PaginationItem>
                        <PaginationNext
                          onClick={() =>
                            setPage((p) => Math.min(totalPages, p + 1))
                          }
                          className={cn(
                            page === totalPages &&
                              'pointer-events-none opacity-50'
                          )}
                        />
                      </PaginationItem>
                    </PaginationContent>
                  </Pagination>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Invoice Details Dialog */}
      <InvoiceDetailsDialog
        invoice={selectedInvoice}
        open={showDetailsDialog}
        onOpenChange={setShowDetailsDialog}
      />
    </div>
  )
}

export default InvoiceHistory
