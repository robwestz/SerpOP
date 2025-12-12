# 🚀 Phase 6: Customer Pages Enhancement - START!

## 📋 Overview

**Phase 6** fokuserar på att förbättra customer-relaterade sidor med avancerad funktionalitet, filter, tabs, och analytics.

---

## 🎯 Goals

### 6.1 Enhanced Customer List Page
- Advanced filters (search, status, date range)
- Sortable table columns
- Pagination
- Bulk actions
- Export functionality

### 6.2 Customer Detail Page with Tabs
- Overview tab
- Links tab (with management)
- Analytics tab
- Notes tab
- Activity history tab

### 6.3 Customer Analytics Components
- Link growth chart
- Publisher distribution
- Anchor text analysis
- Domain quality metrics

### 6.4 Link Management Table
- Editable inline
- Add/Edit/Delete links
- Bulk operations
- Export to CSV

---

## 📁 Files to Create/Update

### Components to Create
```
gui/frontend/src/components/customers/
├── CustomerFilters.tsx         ← Search, filters, date range
├── CustomerTable.tsx           ← Enhanced table with sorting
├── CustomerTabs.tsx            ← Tab navigation
├── OverviewTab.tsx             ← Summary & KPIs
├── LinksTab.tsx                ← Link management
├── AnalyticsTab.tsx            ← Charts & metrics
├── NotesTab.tsx                ← Customer notes
├── ActivityTab.tsx             ← Activity history
├── LinkManagementTable.tsx     ← CRUD for links
├── AddLinkModal.tsx            ← Add new link
├── EditLinkModal.tsx           ← Edit existing link
├── DeleteLinkModal.tsx         ← Confirm delete
└── index.ts                    ← Clean exports
```

### Pages to Update
```
gui/frontend/src/pages/
├── Customers.tsx               ← Enhanced list with filters
└── CustomerDetail.tsx          ← Tab-based detail page
```

### Hooks to Create
```
gui/frontend/src/hooks/
└── useCustomers.ts             ← Customer-specific hooks
```

---

## 🔄 Implementation Order

### Step 6.1: Customer Filters Component
- Search by brand/domain
- Filter by status (active, inactive)
- Date range picker
- Clear filters button

### Step 6.2: Enhanced Customer Table
- Sortable columns
- Pagination controls
- Row selection (checkboxes)
- Action buttons per row

### Step 6.3: Customer Detail Tabs
- Tab navigation component
- Route-based tab switching
- 5 tab content components

### Step 6.4: Link Management
- Table with CRUD operations
- Add/Edit/Delete modals
- Bulk actions
- Export to CSV

### Step 6.5: Analytics Widgets
- Link growth chart (Recharts)
- Publisher pie chart
- Anchor text table
- Domain quality gauge

---

## 🎨 Design Specifications

### Customer List Page Layout
```
┌─────────────────────────────────────┐
│  Page Header                        │
├─────────────────────────────────────┤
│  Filters Row                        │
│  [Search] [Status▾] [Date Range]   │
├─────────────────────────────────────┤
│  Customer Table                     │
│  [☐] Brand  | Links | Status | ... │
│  ────────────────────────────────── │
│  [☐] Acme   | 1245  | Active  |... │
│  [☐] Tech   | 856   | Active  |... │
│  ...                                │
├─────────────────────────────────────┤
│  Pagination                         │
│  « 1 2 3 4 5 »                      │
└─────────────────────────────────────┘
```

### Customer Detail Page Layout
```
┌─────────────────────────────────────┐
│  Customer Header                    │
│  Acme Corp | acme.com               │
├─────────────────────────────────────┤
│  Tabs:                              │
│  [Overview] [Links] [Analytics]...  │
├─────────────────────────────────────┤
│                                     │
│  Tab Content Area                   │
│                                     │
│  (Different for each tab)           │
│                                     │
└─────────────────────────────────────┘
```

### Overview Tab
```
┌─────────────────────────────────────┐
│  KPI Cards (4 columns)              │
│  [Total Links] [Publishers] etc.    │
├─────────────────────────────────────┤
│  Recent Links (table)               │
│  Latest 10 links                    │
├─────────────────────────────────────┤
│  Quick Actions                      │
│  [+ Add Link] [Export] [Notes]      │
└─────────────────────────────────────┘
```

### Links Tab
```
┌─────────────────────────────────────┐
│  Actions Row                        │
│  [+ Add Link] [Bulk Delete] [Export]│
├─────────────────────────────────────┤
│  Links Table (full CRUD)            │
│  [☐] Pub Domain | Target | Anchor..│
│  ────────────────────────────────── │
│  [☐] example.com | /page | text... │
│  [☐] test.com    | /blog | link... │
│  ...                                │
└─────────────────────────────────────┘
```

### Analytics Tab
```
┌─────────────────────────────────────┐
│  Link Growth Chart                  │
│  (Recharts line chart)              │
├─────────────────────────────────────┤
│  [Publisher Pie] [Anchor Table]     │
│  2 columns                          │
└─────────────────────────────────────┘
```

---

## 📊 Data Flow

### Customer List
```
useCustomers() hook
  └─> customerService.getCustomers({ filters, pagination })
      └─> GET /api/customers?search=...&status=...&page=1
          └─> Returns: { customers: [], total: 147, page: 1, pages: 15 }
```

### Customer Detail
```
useCustomer(id) hook
  └─> customerService.getCustomer(id)
      └─> GET /api/customers/:id
          └─> Returns: { customer: {...}, stats: {...} }
```

### Customer Links
```
useCustomerLinks(customerId) hook
  └─> linkService.getLinksByCustomer(customerId)
      └─> GET /api/customers/:id/links
          └─> Returns: { links: [...] }
```

### Link CRUD
```
// Create
useMutation(() => linkService.createLink(data))
  └─> POST /api/links

// Update
useMutation(() => linkService.updateLink(id, data))
  └─> PUT /api/links/:id

// Delete
useMutation(() => linkService.deleteLink(id))
  └─> DELETE /api/links/:id
```

---

## 🎨 Component Patterns

### Filter Component
```tsx
<CustomerFilters
  onFilterChange={(filters) => setFilters(filters)}
  onClear={() => setFilters({})}
/>
```

### Table Component
```tsx
<CustomerTable
  customers={customers}
  sortBy={sortBy}
  sortOrder={sortOrder}
  onSort={(col) => handleSort(col)}
  onRowClick={(customer) => navigate(`/customers/${customer.id}`)}
  selectedRows={selectedRows}
  onSelectRows={(rows) => setSelectedRows(rows)}
/>
```

### Tab Component
```tsx
<CustomerTabs
  activeTab={activeTab}
  onChange={(tab) => setActiveTab(tab)}
  tabs={[
    { id: 'overview', label: 'Overview', icon: LayoutGrid },
    { id: 'links', label: 'Links', icon: Link },
    { id: 'analytics', label: 'Analytics', icon: BarChart },
  ]}
/>
```

---

## 🚀 Let's Begin!

We'll start with **Step 6.1: Customer Hooks** to set up data fetching, then move through each component systematically.

Ready? Let's build! 🎯
