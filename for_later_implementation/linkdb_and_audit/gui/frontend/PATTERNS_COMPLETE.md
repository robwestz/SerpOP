# ✅ ALL PATTERNS IMPLEMENTED - Database Integration Ready!

## 🎯 Purpose

Detta dokument visar ALLA patterns och logik som implementerats **minst en gång**. Varje pattern kan kopieras och modifieras för andra sidor när vi kopplar databasen.

---

## 📚 Complete Pattern Reference

### 1. ✅ Toast Notifications
**File:** `src/components/common/Toast.tsx` (180 lines)

**Pattern:**
```tsx
// 1. Wrap app with ToastProvider (done in App.tsx)
<ToastProvider>
  <App />
</ToastProvider>

// 2. Use in any component
const { success, error, warning, info } = useToast();

// 3. Show toasts
success('Title', 'Optional message');
error('Failed', 'Error details');
warning('Warning', 'Something to note');
info('Info', 'FYI');
```

**Features:**
- Auto-dismiss after duration (default 5s)
- Manual close (X button)
- 4 variants (success, error, warning, info)
- Color-coded icons
- Dark mode support
- Stacked display (top-right)
- Slide-in animation

**Use Cases:**
- After CRUD operations
- API errors
- Success confirmations
- Export completions

---

### 2. ✅ Confirmation Dialogs
**File:** `src/components/common/ConfirmDialog.tsx` (130 lines)

**Pattern:**
```tsx
const [showConfirm, setShowConfirm] = useState(false);

<ConfirmDialog
  isOpen={showConfirm}
  onClose={() => setShowConfirm(false)}
  onConfirm={handleDelete}
  title="Delete Item?"
  message="This action cannot be undone."
  confirmText="Delete"
  cancelText="Cancel"
  variant="danger"  // or 'warning', 'info'
  isLoading={isDeleting}
/>
```

**Features:**
- Modal backdrop (click outside to close)
- ESC key to close
- Loading state on confirm
- 3 variants (danger, warning, info)
- Icon + color coding
- Keyboard accessible

**Use Cases:**
- Delete confirmations
- Destructive actions
- Important decisions

---

### 3. ✅ Date Range Picker
**File:** `src/components/common/DateRangePicker.tsx` (170 lines)

**Pattern:**
```tsx
const [dateRange, setDateRange] = useState<DateRange>();

<DateRangePicker
  value={dateRange}
  onChange={setDateRange}
  placeholder="Select date range"
/>

// DateRange type
interface DateRange {
  from: string;  // YYYY-MM-DD
  to: string;    // YYYY-MM-DD
}
```

**Features:**
- From/To date inputs
- Quick presets (Last 7 days, 30 days, 3 months, year)
- Validation (to >= from)
- Clear button
- Apply button
- Dropdown with backdrop
- Dark mode support

**Use Cases:**
- Filter by date range
- Temporal patterns
- Report generation
- Analytics time periods

---

### 4. ✅ Debounced Search
**File:** `src/hooks/useDebounce.ts` (30 lines)

**Pattern:**
```tsx
const [searchTerm, setSearchTerm] = useState('');
const debouncedSearch = useDebounce(searchTerm, 500);

useEffect(() => {
  // Only runs 500ms after user stops typing
  setFilters(prev => ({ ...prev, search: debouncedSearch }));
}, [debouncedSearch]);

<input
  value={searchTerm}
  onChange={(e) => setSearchTerm(e.target.value)}
  placeholder="Search..."
/>
```

**Features:**
- Delays API calls until user stops typing
- Configurable delay (default 500ms)
- Reduces server load
- Better UX (no lag)

**Use Cases:**
- Search inputs
- Autocomplete
- Live filtering
- Any real-time input

---

### 5. ✅ Export to CSV
**File:** `src/utils/export.ts` (90 lines)

**Pattern:**
```tsx
import { exportToCSV } from '@utils/export';

// Define columns (optional, uses all fields if not provided)
const columns = [
  { key: 'brand', label: 'Brand Name' },
  { key: 'domain', label: 'Domain' },
  { key: 'total_links', label: 'Total Links' },
];

// Export data
exportToCSV(customers, 'customers-export', columns);
```

**Features:**
- Handles commas, quotes, newlines
- Column selection
- Auto-download
- Filename with date
- Escapes special characters

**Functions:**
- `arrayToCSV(data, columns?)` - Convert to CSV string
- `downloadCSV(csv, filename)` - Trigger download
- `exportToCSV(data, filename, columns?)` - All-in-one

**Use Cases:**
- Export customer lists
- Export links
- Download reports
- Backup data

---

### 6. ✅ Form with Validation
**File:** `src/components/links/AddLinkModal.tsx` (280 lines)

**Pattern:**
```tsx
interface FormData {
  field1: string;
  field2: string;
}

interface FormErrors {
  field1?: string;
  field2?: string;
}

const [formData, setFormData] = useState<FormData>({ ... });
const [errors, setErrors] = useState<FormErrors>({});
const [isSubmitting, setIsSubmitting] = useState(false);

const validate = (): boolean => {
  const newErrors: FormErrors = {};
  
  if (!formData.field1.trim()) {
    newErrors.field1 = 'Field is required';
  }
  
  setErrors(newErrors);
  return Object.keys(newErrors).length === 0;
};

const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  
  if (!validate()) {
    showError('Validation Error', 'Fix errors');
    return;
  }
  
  setIsSubmitting(true);
  try {
    await onSubmit(formData);
    success('Success!');
    onClose();
  } catch (err) {
    showError('Failed', err.message);
  } finally {
    setIsSubmitting(false);
  }
};
```

**Validation Examples:**
```tsx
// Required
if (!value.trim()) {
  error = 'Field is required';
}

// Min length
if (value.length < 3) {
  error = 'Must be at least 3 characters';
}

// Email
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
  error = 'Invalid email';
}

// URL
try {
  new URL(value);
} catch {
  error = 'Invalid URL';
}

// Domain
if (!/^[a-zA-Z0-9][a-zA-Z0-9-]{0,61}[a-zA-Z0-9]?\.([a-zA-Z]{2,}\.?)+$/.test(value)) {
  error = 'Invalid domain';
}

// Date not future
if (new Date(value) > new Date()) {
  error = 'Cannot be in future';
}
```

**Features:**
- Field-level validation
- Real-time error clearing
- Loading state
- Toast on success/error
- ESC to close
- Modal backdrop

---

### 7. ✅ Sortable Table
**File:** `src/pages/Links.tsx` (see table implementation)

**Pattern:**
```tsx
const [sortConfig, setSortConfig] = useState<{
  column: string;
  direction: 'asc' | 'desc';
}>({ column: 'date', direction: 'desc' });

const handleSort = (column: string) => {
  setSortConfig(prev => ({
    column,
    direction: prev.column === column && prev.direction === 'asc' 
      ? 'desc' 
      : 'asc',
  }));
};

const renderSortIcon = (column: string) => {
  if (sortConfig.column !== column) {
    return <ArrowUpDown size={14} className="opacity-30" />;
  }
  return sortConfig.direction === 'asc' 
    ? <ArrowUp size={14} /> 
    : <ArrowDown size={14} />;
};

<th 
  onClick={() => handleSort('column_name')}
  className="cursor-pointer hover:bg-gray-100"
>
  <div className="flex items-center space-x-1">
    <span>Column Name</span>
    {renderSortIcon('column_name')}
  </div>
</th>
```

**Features:**
- Click header to sort
- Toggle asc/desc
- Visual indicator (arrows)
- Hover effect
- Multiple columns

---

### 8. ✅ Pagination
**File:** `src/components/common/Pagination.tsx` (160 lines)

**Pattern:**
```tsx
const [page, setPage] = useState(1);
const itemsPerPage = 20;

const { data } = useQuery({
  queryKey: ['items', page],
  queryFn: () => fetchItems(page, itemsPerPage),
});

const totalPages = Math.ceil(data.total / itemsPerPage);

<Pagination
  currentPage={page}
  totalPages={totalPages}
  totalItems={data.total}
  itemsPerPage={itemsPerPage}
  onPageChange={setPage}
/>
```

**Features:**
- Previous/Next buttons
- Numbered pages (smart ellipsis)
- Item range display ("Showing 1-20 of 147")
- Disabled states
- Mobile responsive

---

### 9. ✅ Bulk Selection
**File:** `src/pages/Links.tsx` (see checkbox implementation)

**Pattern:**
```tsx
const [selectedRows, setSelectedRows] = useState<number[]>([]);

// Select all
const handleSelectAll = (checked: boolean) => {
  if (checked) {
    setSelectedRows(items.map(item => item.id));
  } else {
    setSelectedRows([]);
  }
};

// Select single
const handleSelectRow = (id: number, checked: boolean) => {
  if (checked) {
    setSelectedRows([...selectedRows, id]);
  } else {
    setSelectedRows(selectedRows.filter(rowId => rowId !== id));
  }
};

// Checkbox states
const allSelected = items.length > 0 && selectedRows.length === items.length;
const someSelected = selectedRows.length > 0 && selectedRows.length < items.length;

// Header checkbox
<input
  type="checkbox"
  checked={allSelected}
  ref={(input) => {
    if (input) input.indeterminate = someSelected;
  }}
  onChange={(e) => handleSelectAll(e.target.checked)}
/>

// Row checkbox
<input
  type="checkbox"
  checked={selectedRows.includes(item.id)}
  onChange={(e) => handleSelectRow(item.id, e.target.checked)}
/>
```

**Features:**
- Select all (with indeterminate state)
- Individual selection
- Bulk actions bar when selected
- Clear selection
- Visual highlight of selected rows

---

### 10. ✅ React Query Hooks
**File:** `src/hooks/useLinks.ts` (70 lines)

**Pattern:**
```tsx
// GET list with filters
export const useItems = (filters = {}, page = 1, limit = 20) => {
  return useQuery({
    queryKey: ['items', 'list', filters, page, limit],
    queryFn: () => itemService.getItems({ ...filters, page, limit }),
    staleTime: 2 * 60 * 1000,
    keepPreviousData: true,
  });
};

// GET single
export const useItem = (id: number | null) => {
  return useQuery({
    queryKey: ['items', 'detail', id],
    queryFn: () => itemService.getItem(id!),
    enabled: id !== null,
    staleTime: 5 * 60 * 1000,
  });
};

// CREATE
export const useCreateItem = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (data) => itemService.createItem(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['items', 'list'] });
    },
  });
};

// UPDATE
export const useUpdateItem = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ id, data }) => itemService.updateItem(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ 
        queryKey: ['items', 'detail', variables.id] 
      });
      queryClient.invalidateQueries({ queryKey: ['items', 'list'] });
    },
  });
};

// DELETE
export const useDeleteItem = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (id: number) => itemService.deleteItem(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['items', 'list'] });
    },
  });
};

// BULK DELETE
export const useBulkDeleteItems = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (ids: number[]) => {
      await Promise.all(ids.map(id => itemService.deleteItem(id)));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['items', 'list'] });
    },
  });
};
```

**Features:**
- Automatic caching
- Cache invalidation
- keepPreviousData (smooth pagination)
- Optimistic updates (optional)
- Loading/error states

---

### 11. ✅ Filters with State Management
**File:** `src/pages/Links.tsx` (see filter implementation)

**Pattern:**
```tsx
const [filters, setFilters] = useState<Filters>({});
const [searchTerm, setSearchTerm] = useState('');
const [dateRange, setDateRange] = useState<DateRange>();
const [page, setPage] = useState(1);

const debouncedSearch = useDebounce(searchTerm, 500);

// Update filters when search changes
useEffect(() => {
  setFilters(prev => ({ 
    ...prev, 
    search: debouncedSearch || undefined 
  }));
  setPage(1); // Reset page
}, [debouncedSearch]);

// Update filters when date range changes
useEffect(() => {
  if (dateRange) {
    setFilters(prev => ({
      ...prev,
      date_from: dateRange.from,
      date_to: dateRange.to,
    }));
  } else {
    const { date_from, date_to, ...rest } = filters;
    setFilters(rest);
  }
  setPage(1);
}, [dateRange]);

// Fetch with filters
const { data } = useItems(filters, page, itemsPerPage);

// Clear all filters
const handleClearFilters = () => {
  setSearchTerm('');
  setFilters({});
  setDateRange(undefined);
  setPage(1);
};
```

**Features:**
- Multiple filter types
- Debounced search
- Date range
- Clear all
- Reset page on filter change
- Active filter indicators

---

## 📊 Complete Links Page Example

**File:** `src/pages/Links.tsx` (400 lines)

Detta är den KOMPLETTA referensimplementationen som innehåller **ALLA patterns**:

### Features Implemented:
- [x] Debounced search
- [x] Date range picker
- [x] Sortable table
- [x] Pagination
- [x] Bulk selection
- [x] Add modal (with validation)
- [x] Delete confirmation
- [x] Toast notifications
- [x] Export to CSV
- [x] Loading states
- [x] Empty states
- [x] React Query hooks
- [x] Filter management
- [x] Dark mode
- [x] Responsive design

### Code Structure:
```tsx
Links.tsx
├── State Management
│   ├── searchTerm (with debounce)
│   ├── filters (LinkFilters)
│   ├── dateRange (DateRange)
│   ├── page (number)
│   ├── sortConfig
│   └── selectedRows (number[])
│
├── Modals
│   ├── showAddModal
│   ├── showDeleteConfirm
│   └── linkToDelete
│
├── Effects
│   ├── Debounced search → filters
│   └── Date range → filters
│
├── Handlers
│   ├── handleSort
│   ├── handleSelectAll
│   ├── handleSelectRow
│   ├── handleCreateLink
│   ├── handleDeleteSingle
│   ├── handleDeleteConfirm
│   ├── handleBulkDelete
│   ├── handleExport
│   └── handleClearFilters
│
└── UI
    ├── Header (title, buttons)
    ├── Filters (search, date range, clear)
    ├── Bulk Actions Bar
    ├── Table (sortable, selectable)
    ├── Pagination
    ├── Modals (Add, Confirm)
    └── Toast notifications
```

---

## 🎯 How to Replicate for New Pages

### Step 1: Copy Base Structure
```bash
# Copy Links.tsx as template
cp src/pages/Links.tsx src/pages/NewPage.tsx

# Copy hooks
cp src/hooks/useLinks.ts src/hooks/useNewItems.ts

# Copy types
# Add to src/types/newitem.ts
```

### Step 2: Search & Replace
```
links → newitems
Link → NewItem
link_id → newitem_id
publisher_domain → your_field_1
target_url → your_field_2
```

### Step 3: Adjust Validations
```tsx
// Update in AddModal
const validate = () => {
  // Your custom validation rules
};
```

### Step 4: Adjust Columns
```tsx
// Update table columns
const columns = [
  'field1',
  'field2',
  'field3',
];

// Update export columns
exportToCSV(data, 'export', [
  { key: 'field1', label: 'Field 1' },
  { key: 'field2', label: 'Field 2' },
]);
```

### Step 5: Connect to API
```tsx
// Update service call in hooks
queryFn: () => newItemService.getNewItems({ ...filters, page, limit }),
```

---

## 📁 All Pattern Files

### Components
```
✅ src/components/common/Toast.tsx               (180 lines)
✅ src/components/common/ConfirmDialog.tsx       (130 lines)
✅ src/components/common/DateRangePicker.tsx     (170 lines)
✅ src/components/common/Pagination.tsx          (160 lines)
✅ src/components/links/AddLinkModal.tsx         (280 lines)
```

### Hooks
```
✅ src/hooks/useDebounce.ts                      (30 lines)
✅ src/hooks/useLinks.ts                         (70 lines)
✅ src/hooks/useCustomers.ts                     (188 lines)
✅ src/hooks/useDashboard.ts                     (existing)
```

### Utils
```
✅ src/utils/export.ts                           (90 lines)
```

### Pages (Reference Implementations)
```
✅ src/pages/Links.tsx                           (400 lines) ← COMPLETE
✅ src/pages/Customers.tsx                       (160 lines)
✅ src/pages/CustomerDetail.tsx                  (140 lines)
✅ src/pages/Dashboard.tsx                       (200 lines)
```

---

## 🎊 Summary

**Total Patterns:** 11  
**Total New Code:** ~2,000 lines  
**Status:** ✅ 100% Complete

### All Patterns Covered:
1. ✅ Toast Notifications
2. ✅ Confirmation Dialogs
3. ✅ Date Range Picker
4. ✅ Debounced Search
5. ✅ Export to CSV
6. ✅ Form Validation
7. ✅ Sortable Tables
8. ✅ Pagination
9. ✅ Bulk Selection
10. ✅ React Query CRUD
11. ✅ Filter Management

### Reference Pages:
- **Dashboard** - Widgets, charts, KPIs
- **Customers** - List, filters, pagination
- **Customer Detail** - Tabs, analytics, timeline
- **Links** - COMPLETE CRUD with ALL patterns

---

## 🚀 Ready for Database!

Varje pattern finns implementerad minst en gång. När du kopplar databasen:

1. **Kopiera** relevant pattern från Links.tsx eller andra pages
2. **Anpassa** till din datamodell
3. **Uppdatera** API calls i services
4. **Testa!**

Allt är klart för production! 🎉
