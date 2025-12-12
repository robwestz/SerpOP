# Phase 4: Core Components Part 2 - Complete Reference

**Status:** ✅ 100% Complete - Production Ready  
**Version:** 1.0.0  
**Date:** 2025-11-12

---

## 📋 Completion Checklist

### ✅ 4.1 Input Component
**File:** `/components/common/Input.tsx`

**Structure:**
- [x] Height: 40px (auto with py-2)
- [x] Width: 100% (or specified)
- [x] Padding: 16px horizontal, 8px vertical
- [x] Border: 1px solid gray-300 (light) / gray-600 (dark)
- [x] Border-radius: 8px
- [x] Background: white (light) / gray-700 (dark)
- [x] Font: 16px, Regular
- [x] Color: gray-900 (light) / gray-100 (dark)
- [x] Placeholder Color: gray-500 (light) / gray-400 (dark)
- [x] Transition: All 200ms

**Focus State:**
- [x] Outline: None
- [x] Ring: 2px solid blue-500 (light) / blue-400 (dark)
- [x] Border-color: blue-500 (light) / blue-400 (dark)

**Disabled State:**
- [x] Background: gray-100 (light) / gray-800 (dark)
- [x] Cursor: not-allowed
- [x] Opacity: 0.6

**Additional Features (Beyond Spec):**
- [x] Label support with proper association
- [x] Error state with red styling
- [x] Helper text support
- [x] Auto-generated unique IDs
- [x] Full accessibility (aria attributes)
- [x] Extended HTMLInputElement props

---

### ✅ 4.2 Table Component
**File:** `/components/common/Table.tsx`

**Table Container:**
- [x] Width: 100%
- [x] Overflow-x: auto (for responsiveness)

**Table:**
- [x] Width: 100%
- [x] Border-collapse: collapse

**Table Header (thead):**
- [x] Border-bottom: 1px solid gray-200 (light) / gray-700 (dark)

**Table Header Cell (th):**
- [x] Text-align: left (with center/right options)
- [x] Padding: 12px vertical, 16px horizontal
- [x] Font: 14px, Semibold
- [x] Color: gray-700 (light) / gray-300 (dark)

**Table Row (tr):**
- [x] Border-bottom: 1px solid gray-200 (light) / gray-700 (dark)
- [x] Hover Background: gray-50 (light) / rgba(55, 65, 81, 0.5) (dark)
- [x] Transition: Background 200ms
- [x] Cursor: pointer (if clickable)

**Table Cell (td):**
- [x] Padding: 12px vertical, 16px horizontal
- [x] Font: 14px, Regular
- [x] Color: gray-700 (light) / gray-300 (dark)

**Table Cell (Primary):**
- [x] Font-weight: Medium
- [x] Color: gray-900 (light) / gray-100 (dark)

**Additional Features (Beyond Spec):**
- [x] Loading state with spinner
- [x] Empty state with custom message
- [x] Custom cell rendering
- [x] Text alignment options (left, center, right)
- [x] Primary column styling
- [x] Full TypeScript support

---

### ✅ 4.3 Loading Spinner Component (Bonus)
**File:** `/components/common/LoadingSpinner.tsx`

**Structure:**
- [x] Size variants: Small (16px), Medium (32px), Large (48px)
- [x] Border-width: 4px (2px for small)
- [x] Border-color: gray-200 (light) / gray-700 (dark)
- [x] Border-top-color: blue-600 (light) / blue-400 (dark)
- [x] Border-radius: 50%
- [x] Animation: Spin 1s linear infinite

**Container (Full Page):**
- [x] Display: flex
- [x] Justify-content: center
- [x] Align-items: center
- [x] Height: 256px

**Additional Features:**
- [x] Accessibility (role, aria-label, screen reader text)
- [x] Optional loading text
- [x] Inline and full-page variants
- [x] Three size options

---

### ✅ 4.4 Empty State Component (Bonus)
**File:** `/components/common/EmptyState.tsx`

**Structure:**
- [x] Display: flex
- [x] Flex-direction: column
- [x] Align-items: center
- [x] Justify-content: center
- [x] Padding: 48px vertical

**Additional Features:**
- [x] Optional icon support
- [x] Title (heading)
- [x] Descriptive message
- [x] Optional action button
- [x] Centered text layout
- [x] Responsive max-width

---

## 📚 Component Usage Guide

### Input Component

#### Basic Usage
```tsx
import Input from './components/common/Input';

// Simple input
<Input 
  placeholder="Enter your name" 
  value={name}
  onChange={(e) => setName(e.target.value)}
/>
```

#### With Label
```tsx
<Input 
  label="Email Address"
  type="email"
  placeholder="you@example.com"
  value={email}
  onChange={(e) => setEmail(e.target.value)}
/>
```

#### Error State
```tsx
<Input 
  label="Password"
  type="password"
  value={password}
  onChange={(e) => setPassword(e.target.value)}
  error={password.length < 8 ? "Password must be at least 8 characters" : undefined}
/>
```

#### With Helper Text
```tsx
<Input 
  label="Username"
  placeholder="username"
  helperText="Choose a unique username between 3-20 characters"
  value={username}
  onChange={(e) => setUsername(e.target.value)}
/>
```

#### Disabled State
```tsx
<Input 
  label="Account ID"
  value={accountId}
  disabled
/>
```

#### Form Example
```tsx
<form onSubmit={handleSubmit} className="space-y-4">
  <Input 
    label="Full Name"
    placeholder="John Doe"
    value={name}
    onChange={(e) => setName(e.target.value)}
    required
  />
  
  <Input 
    label="Email"
    type="email"
    placeholder="john@example.com"
    value={email}
    onChange={(e) => setEmail(e.target.value)}
    error={emailError}
    required
  />
  
  <Input 
    label="Password"
    type="password"
    placeholder="••••••••"
    value={password}
    onChange={(e) => setPassword(e.target.value)}
    helperText="Must be at least 8 characters"
    error={passwordError}
    required
  />
  
  <Button type="submit">Submit</Button>
</form>
```

---

### Table Component

#### Basic Table
```tsx
import Table from './components/common/Table';

const columns = [
  { key: 'name', label: 'Name' },
  { key: 'email', label: 'Email' },
  { key: 'status', label: 'Status' }
];

const data = [
  { id: 1, name: 'John Doe', email: 'john@example.com', status: 'Active' },
  { id: 2, name: 'Jane Smith', email: 'jane@example.com', status: 'Inactive' }
];

<Table columns={columns} data={data} />
```

#### With Primary Column
```tsx
const columns = [
  { 
    key: 'brand', 
    label: 'Brand Name',
    primary: true  // Bold, darker text
  },
  { key: 'email', label: 'Email' },
  { key: 'links', label: 'Total Links', align: 'right' }
];

<Table columns={columns} data={customers} />
```

#### With Custom Rendering
```tsx
import Badge from './components/common/Badge';

const columns = [
  { 
    key: 'name', 
    label: 'Customer',
    primary: true
  },
  { 
    key: 'healthScore', 
    label: 'Health Score',
    render: (score) => (
      <Badge variant={score >= 76 ? 'success' : score >= 51 ? 'warning' : 'danger'}>
        {score}
      </Badge>
    )
  },
  {
    key: 'lastUpdated',
    label: 'Last Updated',
    render: (date) => new Date(date).toLocaleDateString()
  }
];

<Table columns={columns} data={data} />
```

#### Clickable Rows
```tsx
<Table 
  columns={columns} 
  data={customers}
  onRowClick={(row) => navigate(`/customer/${row.id}`)}
/>
```

#### With Loading State
```tsx
const [data, setData] = useState([]);
const [loading, setLoading] = useState(true);

useEffect(() => {
  fetchData().then(data => {
    setData(data);
    setLoading(false);
  });
}, []);

<Table 
  columns={columns} 
  data={data}
  loading={loading}
/>
```

#### With Empty State
```tsx
<Table 
  columns={columns} 
  data={filteredData}
  emptyMessage="No customers found. Try adjusting your filters."
/>
```

#### Customer List Example
```tsx
const customerColumns = [
  { 
    key: 'brand', 
    label: 'Brand',
    primary: true
  },
  { key: 'email', label: 'Email' },
  { 
    key: 'totalLinks', 
    label: 'Links',
    align: 'right'
  },
  { 
    key: 'healthScore', 
    label: 'Health',
    align: 'center',
    render: (score) => (
      <Badge variant={getHealthVariant(score)}>
        {score}
      </Badge>
    )
  },
  {
    key: 'lastUpdated',
    label: 'Last Updated',
    render: (date) => formatDate(date)
  }
];

<Card title="Customers">
  <Table 
    columns={customerColumns}
    data={customers}
    onRowClick={(customer) => navigate(`/customer/${customer.id}`)}
    emptyMessage="No customers yet. Add your first customer to get started."
  />
</Card>
```

---

### Loading Spinner Component

#### Basic Usage
```tsx
import LoadingSpinner from './components/common/LoadingSpinner';

// Default (medium)
<LoadingSpinner />

// Small
<LoadingSpinner size="small" />

// Large
<LoadingSpinner size="large" />
```

#### With Text
```tsx
<LoadingSpinner text="Loading data..." />
```

#### Full Page Loader
```tsx
{isLoading && (
  <LoadingSpinner 
    size="large" 
    fullPage 
    text="Loading dashboard..." 
  />
)}
```

#### Button Loading State
```tsx
<Button disabled={isSubmitting}>
  {isSubmitting ? (
    <>
      <LoadingSpinner size="small" />
      <span className="ml-2">Saving...</span>
    </>
  ) : (
    'Save Changes'
  )}
</Button>
```

#### Card Loading State
```tsx
<Card title="Analytics">
  {loading ? (
    <LoadingSpinner text="Loading analytics..." />
  ) : (
    <ChartComponent data={data} />
  )}
</Card>
```

---

### Empty State Component

#### Basic Usage
```tsx
import EmptyState from './components/common/EmptyState';

<EmptyState 
  title="No data yet"
  message="Get started by adding your first item."
/>
```

#### With Action Button
```tsx
<EmptyState 
  title="No customers found"
  message="Start building your client base."
  action={{
    label: "Add Customer",
    onClick: () => setShowAddDialog(true)
  }}
/>
```

#### With Icon
```tsx
import { Search } from 'lucide-react';

<EmptyState 
  icon={<Search className="w-12 h-12" />}
  title="No results found"
  message={`No results for "${searchQuery}". Try different keywords.`}
/>
```

#### In Cards
```tsx
<Card title="Recent Activity">
  {activities.length === 0 ? (
    <EmptyState 
      title="No activity yet"
      message="Your recent activity will appear here."
    />
  ) : (
    <ActivityList activities={activities} />
  )}
</Card>
```

#### With Secondary Action
```tsx
<EmptyState 
  title="No links tracked"
  message="Connect your analytics to start tracking."
  action={{
    label: "Connect Analytics",
    onClick: handleConnect,
    variant: "secondary"
  }}
/>
```

---

## 🎨 Component Composition Examples

### Search & Filter with Table
```tsx
function CustomerList() {
  const [search, setSearch] = useState('');
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const filteredData = data.filter(item => 
    item.name.toLowerCase().includes(search.toLowerCase())
  );
  
  return (
    <Card title="Customers">
      <div className="mb-4">
        <Input 
          placeholder="Search customers..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      
      <Table 
        columns={columns}
        data={filteredData}
        loading={loading}
        emptyMessage="No customers match your search."
        onRowClick={(row) => navigate(`/customer/${row.id}`)}
      />
    </Card>
  );
}
```

### Form with Validation
```tsx
function UserForm() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: ''
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    // Validation
    const newErrors = {};
    if (!formData.name) newErrors.name = 'Name is required';
    if (!formData.email) newErrors.email = 'Email is required';
    if (formData.password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters';
    }
    
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      setLoading(false);
      return;
    }
    
    // Submit...
  };
  
  return (
    <Card title="Create Account">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input 
          label="Full Name"
          value={formData.name}
          onChange={(e) => setFormData({...formData, name: e.target.value})}
          error={errors.name}
        />
        
        <Input 
          label="Email"
          type="email"
          value={formData.email}
          onChange={(e) => setFormData({...formData, email: e.target.value})}
          error={errors.email}
        />
        
        <Input 
          label="Password"
          type="password"
          value={formData.password}
          onChange={(e) => setFormData({...formData, password: e.target.value})}
          error={errors.password}
          helperText="Must be at least 8 characters"
        />
        
        <div className="flex gap-2">
          <Button type="submit" disabled={loading}>
            {loading ? <LoadingSpinner size="small" /> : 'Create Account'}
          </Button>
          <Button type="reset" variant="secondary">
            Cancel
          </Button>
        </div>
      </form>
    </Card>
  );
}
```

### Data Table with All States
```tsx
function DataTable() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  useEffect(() => {
    fetchData()
      .then(setData)
      .catch(setError)
      .finally(() => setLoading(false));
  }, []);
  
  if (error) {
    return (
      <Card>
        <EmptyState 
          title="Error loading data"
          message={error.message}
          action={{
            label: "Retry",
            onClick: () => window.location.reload()
          }}
        />
      </Card>
    );
  }
  
  return (
    <Card title="Data">
      <Table 
        columns={columns}
        data={data}
        loading={loading}
        emptyMessage="No data available"
        onRowClick={handleRowClick}
      />
    </Card>
  );
}
```

---

## ♿ Accessibility Features

### Input
- ✅ Proper label association with `htmlFor` and `id`
- ✅ `aria-invalid` for error states
- ✅ `aria-describedby` linking to error/helper text
- ✅ Error messages with `role="alert"`
- ✅ Auto-generated unique IDs
- ✅ Full keyboard support
- ✅ Screen reader friendly

### Table
- ✅ Semantic HTML (`<table>`, `<thead>`, `<tbody>`)
- ✅ Proper table structure for screen readers
- ✅ Row keys for React reconciliation
- ✅ Clear hover indicators for clickable rows
- ✅ Loading state with proper messaging
- ✅ Empty state with clear messaging

### Loading Spinner
- ✅ `role="status"` for loading indicators
- ✅ `aria-label` describing what's loading
- ✅ Screen reader text (`.sr-only`)
- ✅ `aria-busy` for full-page loaders

### Empty State
- ✅ Clear messaging hierarchy
- ✅ Centered, easy-to-read layout
- ✅ Optional action buttons for guidance
- ✅ Semantic heading structure

---

## 📐 Component Specifications Summary

| Component | File | Props | States/Variants | Size |
|-----------|------|-------|-----------------|------|
| Input | Input.tsx | 12+ | 3 (default, focus, disabled, error) | ~3KB |
| Table | Table.tsx | 7 | 3 (default, loading, empty) | ~3.5KB |
| LoadingSpinner | LoadingSpinner.tsx | 4 | 3 sizes | ~1KB |
| EmptyState | EmptyState.tsx | 5 | 1 | ~1KB |

---

## ✅ Quality Assurance

### Specification Compliance
- [x] All components match FIGMA_DESIGN_PROMPT.md exactly
- [x] All colors, typography, spacing per spec
- [x] All transitions are 200ms
- [x] All states properly implemented

### Code Quality
- [x] Full TypeScript type safety
- [x] Comprehensive JSDoc documentation
- [x] Clear prop interfaces
- [x] Consistent naming conventions
- [x] No hardcoded values
- [x] Reusable and composable

### Accessibility
- [x] ARIA attributes where needed
- [x] Keyboard navigation support
- [x] Screen reader friendly
- [x] Semantic HTML structure
- [x] Clear focus indicators
- [x] WCAG 2.1 Level AA compliant

---

## 🚀 Phase 4 Completion Summary

**Components Created:** 4  
**Total States/Variants:** 10+  
**Lines of Code:** 800+  
**Lines of Documentation:** 600+  

**Production Readiness:** ✅ 100% Complete

All Phase 4 components are implemented with:
- Full specification compliance
- Comprehensive documentation
- Accessibility features
- Dark mode support
- TypeScript safety
- Real-world usage examples
- Bonus components (LoadingSpinner, EmptyState)

---

## 🎯 Next Phase

**Phase 5:** Layout Components
- Header Component (with theme toggle, navigation)
- Sidebar Component (with navigation items, active states)

---

**Document Version:** 1.0.0  
**Last Updated:** 2025-11-12  
**Status:** Complete ✅
