# 🧩 LinkDB GUI - Component API Reference

**Complete API documentation for all components**

**Version:** 1.0  
**Date:** 2025-11-12

---

## 📋 Table of Contents

1. [Layout Components](#layout-components)
2. [Page Components](#page-components)
3. [Common Components](#common-components)
4. [Navigation Components](#navigation-components)
5. [Chart Components](#chart-components)
6. [Table Components](#table-components)
7. [UI Components (Shadcn)](#ui-components-shadcn)
8. [Hooks](#hooks)

---

## 📐 Layout Components

### MainLayout

**Location:** `/components/layout/MainLayout.tsx`

**Purpose:** Main application wrapper with sidebar and header

**Props:**
```typescript
interface MainLayoutProps {
  activeRoute: string;          // Current active route
  pageTitle: string;            // Page title for header
  isDarkMode: boolean;          // Dark mode state
  onNavigate: (route: string) => void;  // Navigation handler
  onToggleTheme: () => void;    // Theme toggle handler
  children: React.ReactNode;    // Page content
}
```

**Usage:**
```tsx
<MainLayout
  activeRoute="dashboard"
  pageTitle="Dashboard"
  isDarkMode={isDarkMode}
  onNavigate={(route) => setActiveRoute(route)}
  onToggleTheme={() => toggleTheme()}
>
  <Dashboard />
</MainLayout>
```

**Structure:**
- Sidebar (left, 256px width)
- Header (top, 64px height)
- Main content area (scrollable)

**Measurements:**
- Sidebar width: `256px` (w-64)
- Header height: `64px` (h-16)
- Content padding: `32px` (p-8)

---

### Header

**Location:** `/components/layout/Header.tsx`

**Purpose:** Top navigation bar with page title and theme toggle

**Props:**
```typescript
interface HeaderProps {
  pageTitle: string;
  isDarkMode: boolean;
  onToggleTheme: () => void;
}
```

**Features:**
- Page title display (H1)
- Theme toggle button
- Breadcrumbs (if applicable)

**Styling:**
- Height: `64px`
- Background: `bg-white dark:bg-gray-800`
- Border bottom: `1px solid gray-200/gray-700`
- Padding: `16px horizontal`

---

### Sidebar

**Location:** `/components/layout/Sidebar.tsx`

**Purpose:** Left navigation menu with routes

**Props:**
```typescript
interface SidebarProps {
  activeRoute: string;
  onNavigate: (route: string) => void;
}
```

**Navigation Items:**
```typescript
const navItems = [
  { route: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { route: 'customers', label: 'Customers', icon: Users },
  { route: 'customer-analysis', label: 'Customer Analysis', icon: BarChart3 },
  { route: 'link-explorer', label: 'Link Explorer', icon: Link },
  { route: 'competitive', label: 'Competitive', icon: TrendingUp },
  { route: 'ai-chat', label: 'AI Assistant', icon: MessageSquare },
  { route: 'settings', label: 'Settings', icon: Settings }
];
```

**Styling:**
- Width: `256px` (w-64)
- Background: `bg-white dark:bg-gray-800`
- Active item: `bg-blue-50 dark:bg-blue-900/20`
- Hover: `bg-gray-100 dark:bg-gray-700`
- Item height: `40px`

---

## 📄 Page Components

### Dashboard

**Location:** `/components/pages/Dashboard.tsx`

**Purpose:** Analytics dashboard overview

**Structure:**
- KPI cards (3 columns)
- Top performers table
- Charts (pie, line, bar)

**Components used:**
- StatCard (x3)
- Card
- PieChart, LineChart, BarChart
- DataTable

---

### CustomerList

**Location:** `/components/pages/CustomerList.tsx`

**Purpose:** List of all customers in table format

**Props:**
```typescript
interface CustomerListProps {
  onCustomerClick: (customer: any) => void;
}
```

**Features:**
- Search/filter card
- Customer table with sorting
- Click row to view details

**Data structure:**
```typescript
interface Customer {
  id: number;
  domain: string;
  brand: string;
  health: number;
  backlinks: number;
  referring_domains: number;
  domain_rating: number;
  status: 'active' | 'warning' | 'critical';
}
```

---

### CustomerAnalysis

**Location:** `/components/pages/CustomerAnalysis.tsx`

**Purpose:** Detailed customer analytics with tabs

**Props:**
```typescript
interface CustomerAnalysisProps {
  customer: any;  // Selected customer data
}
```

**Tabs:**
1. Overview - Executive summary
2. Backlinks - All backlinks table
3. Anchors - Anchor text distribution
4. Top Pages - Best performing pages
5. Competitors - Competitive analysis
6. Trends - Historical trends

**Components per tab:**
- Tab 1: Summary cards, charts
- Tab 2: Backlinks table
- Tab 3: Anchor distribution bars
- Tab 4: Top pages table
- Tab 5: Competitor comparison
- Tab 6: Trend charts

---

### LinkExplorer

**Location:** `/components/pages/LinkExplorer.tsx`

**Purpose:** Browse and filter all links

**Features:**
- Filter sidebar (type, status, DA range)
- Link table
- Pagination

---

### CompetitiveBenchmarking

**Location:** `/components/pages/CompetitiveBenchmarking.tsx`

**Purpose:** Compare performance vs competitors

**Features:**
- Competitor selector
- Comparison table
- Performance charts
- Gap analysis

---

### AIChat

**Location:** `/components/pages/AIChat.tsx`

**Purpose:** AI assistant chat interface

**Features:**
- Chat message list
- Message input
- Example questions
- Insights panel
- Recommendations

**Message structure:**
```typescript
interface Message {
  id: number;
  type: 'user' | 'ai';
  content: string;
  timestamp: string;
}
```

---

### Settings

**Location:** `/components/pages/Settings.tsx`

**Purpose:** App configuration and preferences

**Settings sections:**
1. Account Settings
2. Notification Preferences
3. API Configuration
4. Display Preferences

---

## 🎨 Common Components

### Card

**Location:** `/components/common/Card.tsx`

**Purpose:** Container component with consistent styling

**Props:**
```typescript
interface CardProps {
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  className?: string;
}
```

**Usage:**
```tsx
<Card title="Analytics" subtitle="Last 30 days">
  <p>Card content</p>
</Card>
```

**Styling:**
- Background: `bg-white dark:bg-gray-800`
- Border: `border border-gray-200 dark:border-gray-700`
- Border radius: `8px` (rounded-lg)
- Padding: `24px` (p-6)
- Shadow: `shadow-sm`

---

### Badge

**Location:** `/components/common/Badge.tsx`

**Purpose:** Status indicators and labels

**Props:**
```typescript
interface BadgeProps {
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info';
  children: React.ReactNode;
  className?: string;
}
```

**Variants:**
- `default`: Gray (`bg-gray-100 text-gray-800`)
- `success`: Green (`bg-green-100 text-green-800`)
- `warning`: Yellow (`bg-yellow-100 text-yellow-800`)
- `danger`: Red (`bg-red-100 text-red-800`)
- `info`: Blue (`bg-blue-100 text-blue-800`)

**Usage:**
```tsx
<Badge variant="success">Active</Badge>
<Badge variant="danger">Critical</Badge>
```

**Measurements:**
- Height: `24px`
- Padding: `10px horizontal, 2px vertical`
- Border radius: `9999px` (rounded-full)
- Font size: `12px`

---

### Button

**Location:** `/components/common/Button.tsx`

**Props:**
```typescript
interface ButtonProps {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  onClick?: () => void;
  disabled?: boolean;
  children: React.ReactNode;
  className?: string;
}
```

**Variants:**
- `primary`: `bg-blue-600 text-white hover:bg-blue-700`
- `secondary`: `bg-gray-200 text-gray-900 hover:bg-gray-300`
- `danger`: `bg-red-600 text-white hover:bg-red-700`
- `ghost`: `bg-transparent hover:bg-gray-100`

**Sizes:**
- `sm`: `h-8 px-3 text-sm`
- `md`: `h-10 px-4 text-base` (default)
- `lg`: `h-12 px-6 text-lg`

**Usage:**
```tsx
<Button variant="primary" size="md" onClick={handleSave}>
  Save Changes
</Button>
```

---

### StatCard

**Location:** `/components/common/StatCard.tsx`

**Purpose:** KPI display card

**Props:**
```typescript
interface StatCardProps {
  title: string;
  value: string | number;
  change?: number;          // Percentage change
  trend?: 'up' | 'down';    // Trend direction
  icon?: React.ReactNode;   // Icon component
}
```

**Usage:**
```tsx
<StatCard
  title="Total Backlinks"
  value="12,847"
  change={12.5}
  trend="up"
  icon={<TrendingUp className="w-5 h-5" />}
/>
```

**Features:**
- Large value display
- Percentage change indicator
- Trend arrow (up/down)
- Color coding (green for up, red for down)
- Icon support

---

### HealthGauge

**Location:** `/components/common/HealthGauge.tsx`

**Purpose:** Circular health score indicator

**Props:**
```typescript
interface HealthGaugeProps {
  score: number;      // 0-100
  size?: number;      // Diameter in pixels (default: 150)
  label?: string;     // Optional label below score
}
```

**Usage:**
```tsx
<HealthGauge score={78} size={150} label="Link Health" />
```

**Color coding:**
- **0-40:** Red (`#EF4444`) - Critical
- **41-70:** Yellow (`#F59E0B`) - Warning
- **71-100:** Green (`#10B981`) - Healthy

**Visual:**
- Circular SVG progress
- Center text showing score
- Label below (optional)
- Responsive to dark mode

---

### ProgressBar

**Location:** `/components/common/ProgressBar.tsx`

**Props:**
```typescript
interface ProgressBarProps {
  value: number;        // 0-100
  max?: number;         // Maximum value (default: 100)
  label?: string;       // Label text
  showValue?: boolean;  // Show percentage text
  color?: string;       // Bar color (Tailwind class)
}
```

**Usage:**
```tsx
<ProgressBar
  value={75}
  label="Domain Authority"
  showValue={true}
  color="bg-blue-600"
/>
```

---

### ThemeToggle

**Location:** `/components/common/ThemeToggle.tsx`

**Props:**
```typescript
interface ThemeToggleProps {
  isDarkMode: boolean;
  onToggle: () => void;
}
```

**Usage:**
```tsx
<ThemeToggle
  isDarkMode={isDarkMode}
  onToggle={() => setIsDarkMode(!isDarkMode)}
/>
```

**Icons:**
- Light mode: `Sun` icon
- Dark mode: `Moon` icon

**Animation:**
- Smooth icon transition
- Hover effect

---

## 🧭 Navigation Components

### Breadcrumbs

**Location:** `/components/navigation/Breadcrumbs.tsx`

**Props:**
```typescript
interface BreadcrumbItem {
  label: string;
  route?: string;  // Optional (last item has no route)
}

interface BreadcrumbsProps {
  items: BreadcrumbItem[];
  onNavigate?: (route: string) => void;
}
```

**Usage:**
```tsx
<Breadcrumbs
  items={[
    { label: 'Dashboard', route: 'dashboard' },
    { label: 'Customers', route: 'customers' },
    { label: 'techstartup.com' }  // Current page (no route)
  ]}
  onNavigate={(route) => navigate(route)}
/>
```

**Features:**
- Clickable breadcrumb links
- ChevronRight separators
- Last item non-clickable
- Hover states

---

### PageTransition

**Location:** `/components/navigation/PageTransition.tsx`

**Props:**
```typescript
interface PageTransitionProps {
  children: React.ReactNode;
  mode?: 'fade' | 'slide' | 'scale';
  direction?: 'left' | 'right' | 'up' | 'down';
  duration?: number;  // In seconds (default: 0.3)
}
```

**Usage:**
```tsx
<AnimatePresence mode="wait">
  <PageTransition key={pageKey} mode="fade">
    <Dashboard />
  </PageTransition>
</AnimatePresence>
```

**Modes:**
- `fade`: Opacity transition
- `slide`: Slide with fade
- `scale`: Scale with fade

---

### KeyboardShortcutHint

**Location:** `/components/common/KeyboardShortcutHint.tsx`

**Components:**

#### 1. KeyboardShortcutHint
```typescript
interface KeyboardShortcutHintProps {
  shortcut: string;
  label?: string;
  className?: string;
}
```

**Usage:**
```tsx
<KeyboardShortcutHint shortcut="⌘K" label="Search" />
```

#### 2. KeyboardShortcutsHelp
```typescript
interface ShortcutItem {
  keys: string;
  description: string;
}

interface KeyboardShortcutsHelpProps {
  shortcuts: ShortcutItem[];
  isOpen: boolean;
  onClose: () => void;
}
```

**Usage:**
```tsx
<KeyboardShortcutsHelp
  shortcuts={[
    { keys: '⌘/Ctrl + 1', description: 'Go to Dashboard' },
    { keys: '⌘/Ctrl + /', description: 'Toggle theme' }
  ]}
  isOpen={isOpen}
  onClose={() => setIsOpen(false)}
/>
```

---

## 📊 Chart Components

All chart components use **Recharts** library.

### Common Props
```typescript
interface BaseChartProps {
  data: any[];
  width?: number | string;
  height?: number;
  colors?: string[];
}
```

---

### PieChart

**Location:** `/components/charts/PieChart.tsx`

**Props:**
```typescript
interface PieChartProps extends BaseChartProps {
  dataKey?: string;       // Value key (default: 'value')
  nameKey?: string;       // Label key (default: 'name')
  showLegend?: boolean;   // Show legend (default: true)
}
```

**Data structure:**
```typescript
const data = [
  { name: 'Category A', value: 400 },
  { name: 'Category B', value: 300 },
  { name: 'Category C', value: 200 }
];
```

**Usage:**
```tsx
<PieChart
  data={data}
  height={300}
  colors={['#3B82F6', '#10B981', '#F59E0B']}
/>
```

---

### BarChart

**Location:** `/components/charts/BarChart.tsx`

**Props:**
```typescript
interface BarChartProps extends BaseChartProps {
  xKey: string;     // X-axis data key
  yKeys: string[];  // Y-axis data keys (multiple bars)
}
```

**Usage:**
```tsx
<BarChart
  data={data}
  xKey="month"
  yKeys={['backlinks', 'referring_domains']}
  height={300}
/>
```

---

### LineChart

**Location:** `/components/charts/LineChart.tsx`

**Props:**
```typescript
interface LineChartProps extends BaseChartProps {
  xKey: string;
  yKeys: string[];
  showGrid?: boolean;
}
```

**Usage:**
```tsx
<LineChart
  data={trendData}
  xKey="date"
  yKeys={['health_score']}
  height={300}
  showGrid={true}
/>
```

---

### AreaChart

**Location:** `/components/charts/AreaChart.tsx`

**Similar to LineChart but with filled area.**

---

## 📋 Table Components

### DataTable

**Location:** `/components/tables/DataTable.tsx`

**Props:**
```typescript
interface Column {
  key: string;
  label: string;
  sortable?: boolean;
  render?: (value: any, row: any) => React.ReactNode;
}

interface DataTableProps {
  columns: Column[];
  data: any[];
  onRowClick?: (row: any) => void;
  className?: string;
}
```

**Usage:**
```tsx
<DataTable
  columns={[
    { 
      key: 'domain', 
      label: 'Domain', 
      sortable: true 
    },
    { 
      key: 'health', 
      label: 'Health', 
      sortable: true,
      render: (value) => <HealthGauge score={value} size={60} />
    },
    {
      key: 'status',
      label: 'Status',
      render: (value) => <Badge variant={value}>{value}</Badge>
    }
  ]}
  data={customers}
  onRowClick={(customer) => viewCustomer(customer)}
/>
```

**Features:**
- Column sorting (click headers)
- Custom cell rendering
- Row click handlers
- Hover states
- Dark mode support

---

## 🎨 UI Components (Shadcn)

Located in `/components/ui/`

### Button
```tsx
import { Button } from "./components/ui/button";

<Button variant="default" size="default">Click me</Button>
```

### Card
```tsx
import { Card, CardHeader, CardTitle, CardContent } from "./components/ui/card";

<Card>
  <CardHeader>
    <CardTitle>Title</CardTitle>
  </CardHeader>
  <CardContent>Content</CardContent>
</Card>
```

### Table
```tsx
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "./components/ui/table";

<Table>
  <TableHeader>
    <TableRow>
      <TableHead>Name</TableHead>
    </TableRow>
  </TableHeader>
  <TableBody>
    <TableRow>
      <TableCell>John</TableCell>
    </TableRow>
  </TableBody>
</Table>
```

**See Shadcn documentation for full API of 30+ components.**

---

## 🔧 Hooks

### useKeyboardShortcuts

**Location:** `/hooks/useKeyboardShortcuts.tsx`

**Props:**
```typescript
interface KeyboardShortcutHandlers {
  onSearch?: () => void;
  onToggleTheme?: () => void;
  onNavigate?: (route: string) => void;
  onEscape?: () => void;
}
```

**Usage:**
```tsx
useKeyboardShortcuts({
  onToggleTheme: () => setDarkMode(!darkMode),
  onNavigate: (route) => navigate(route),
  onEscape: () => closeModals()
});
```

**Shortcuts registered:**
- `Cmd/Ctrl + K`: Search
- `Cmd/Ctrl + /`: Toggle theme
- `Cmd/Ctrl + 1-7`: Navigate
- `Esc`: Close/cancel

---

### useLocalStorage

**Location:** `/hooks/useLocalStorage.tsx`

**Signature:**
```typescript
function useLocalStorage<T>(
  key: string, 
  initialValue: T
): [T, (value: T | ((val: T) => T)) => void]
```

**Usage:**
```tsx
const [theme, setTheme] = useLocalStorage('app-theme', 'light');
const [filters, setFilters] = useLocalStorage('filters', {});

// Updates state AND localStorage
setTheme('dark');
```

**Helper functions:**
```typescript
// Clear all items with prefix
clearLocalStoragePrefix('linkdb-');

// Get all items with prefix
getLocalStoragePrefix('linkdb-');
```

---

## 📚 Usage Examples

### Complete Page Example

```tsx
import Card from './components/common/Card';
import StatCard from './components/common/StatCard';
import PieChart from './components/charts/PieChart';
import { TrendingUp } from 'lucide-react';

export default function MyPage() {
  const stats = [
    { title: 'Total Links', value: '12,847', change: 12.5, trend: 'up' },
    { title: 'Domains', value: '3,421', change: -3.2, trend: 'down' }
  ];
  
  const chartData = [
    { name: 'Dofollow', value: 8500 },
    { name: 'Nofollow', value: 4347 }
  ];
  
  return (
    <div>
      <h1>My Page</h1>
      
      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        {stats.map(stat => (
          <StatCard key={stat.title} {...stat} icon={<TrendingUp />} />
        ))}
      </div>
      
      {/* Chart */}
      <Card title="Link Distribution">
        <PieChart data={chartData} height={300} />
      </Card>
    </div>
  );
}
```

---

## ✅ Component Checklist

When creating a new component:

- [ ] Define TypeScript interface for props
- [ ] Add JSDoc comment with description
- [ ] Support dark mode (dark: variants)
- [ ] Make responsive (sm:, md:, lg: breakpoints)
- [ ] Export as default
- [ ] Add to this documentation

---

## 🎉 Summary

**Total Components:**
- Layout: 3
- Pages: 7
- Common: 10+
- Navigation: 3
- Charts: 4
- Tables: 3
- UI (Shadcn): 30+
- Hooks: 2

**All components are:**
- ✅ TypeScript typed
- ✅ Dark mode compatible
- ✅ Responsive
- ✅ Documented
- ✅ Production ready

---

**For implementation details, see DEVELOPER_GUIDE.md**
