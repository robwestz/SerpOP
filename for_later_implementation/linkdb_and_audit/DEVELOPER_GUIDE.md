# 👨‍💻 LinkDB GUI - Developer Guide

**Complete developer documentation for LinkDB GUI**

**Version:** 1.0  
**Date:** 2025-11-12  
**Framework:** React + TypeScript + Tailwind CSS

---

## 📋 Table of Contents

1. [Project Overview](#project-overview)
2. [Tech Stack](#tech-stack)
3. [Project Structure](#project-structure)
4. [Design System](#design-system)
5. [Components Guide](#components-guide)
6. [State Management](#state-management)
7. [Routing & Navigation](#routing--navigation)
8. [Styling Guidelines](#styling-guidelines)
9. [Dark Mode](#dark-mode)
10. [Best Practices](#best-practices)
11. [Adding New Features](#adding-new-features)
12. [Common Patterns](#common-patterns)

---

## 🎯 Project Overview

LinkDB GUI is a professional SEO link analysis dashboard application with 7 main pages, dark mode support, responsive layouts, and advanced interactions.

### Key Features:
- ✅ 7 fully functional pages
- ✅ Light/Dark mode with persistence
- ✅ Responsive design (mobile, tablet, desktop)
- ✅ 30+ reusable components
- ✅ Keyboard shortcuts
- ✅ Page transitions
- ✅ Data visualization with Recharts
- ✅ TypeScript throughout

### Pages:
1. **Dashboard** - Analytics overview with KPIs
2. **Customer List** - Table of all customers
3. **Customer Analysis** - Detailed customer analytics with 6 tabs
4. **Link Explorer** - Browse and filter links
5. **Competitive Benchmarking** - Compare competitors
6. **AI Chat** - AI assistant interface
7. **Settings** - App configuration

---

## 🛠 Tech Stack

### Core:
- **React** 18+ (with Hooks)
- **TypeScript** (strict mode)
- **Tailwind CSS** 4.0 (utility-first)

### Libraries:
- **recharts** - Charts and data visualization
- **motion/react** (Framer Motion) - Animations
- **lucide-react** - Icons
- **react-slick** - Carousels (if needed)

### Development:
- **Vite** - Build tool (assumed)
- **ESLint** - Linting
- **Prettier** - Code formatting

---

## 📁 Project Structure

```
/
├── App.tsx                          # Main app component
├── styles/
│   ├── globals.css                  # Global styles & Tailwind config
│   └── design_prompt.md             # Complete design specification
│
├── components/
│   ├── layout/
│   │   ├── MainLayout.tsx          # Main app layout (sidebar + header)
│   │   ├── Header.tsx              # Top header with title & theme toggle
│   │   └── Sidebar.tsx             # Left navigation sidebar
│   │
│   ├── pages/
│   │   ├── Dashboard.tsx           # Dashboard page
│   │   ├── CustomerList.tsx        # Customer list page
│   │   ├── CustomerAnalysis.tsx    # Customer analysis page
│   │   ├── LinkExplorer.tsx        # Link explorer page
│   │   ├── CompetitiveBenchmarking.tsx
│   │   ├── AIChat.tsx              # AI chat page
│   │   └── Settings.tsx            # Settings page
│   │
│   ├── common/
│   │   ├── Card.tsx                # Card container
│   │   ├── Badge.tsx               # Status badges
│   │   ├── Button.tsx              # Buttons
│   │   ├── HealthGauge.tsx         # Circular health indicator
│   │   ├── StatCard.tsx            # KPI stat cards
│   │   ├── ProgressBar.tsx         # Progress bars
│   │   ├── ThemeToggle.tsx         # Theme toggle button
│   │   └── KeyboardShortcutHint.tsx # Keyboard shortcut UI
│   │
│   ├── navigation/
│   │   ├── Breadcrumbs.tsx         # Breadcrumb navigation
│   │   └── PageTransition.tsx      # Page transition animations
│   │
│   ├── charts/
│   │   ├── PieChart.tsx            # Pie chart component
│   │   ├── BarChart.tsx            # Bar chart component
│   │   ├── LineChart.tsx           # Line chart component
│   │   └── AreaChart.tsx           # Area chart component
│   │
│   ├── tables/
│   │   ├── DataTable.tsx           # Reusable data table
│   │   ├── CustomerTable.tsx       # Customer-specific table
│   │   └── LinkTable.tsx           # Link-specific table
│   │
│   └── ui/                          # Shadcn UI components
│       ├── button.tsx
│       ├── card.tsx
│       ├── table.tsx
│       └── ... (30+ components)
│
├── hooks/
│   ├── useKeyboardShortcuts.tsx    # Keyboard shortcut hook
│   └── useLocalStorage.tsx         # localStorage persistence hook
│
└── Documentation/
    ├── DEVELOPER_GUIDE.md          # This file
    ├── COMPONENT_API.md            # Component API reference
    ├── TAILWIND_REFERENCE.md       # Tailwind & design tokens
    ├── ARCHITECTURE.md             # Architecture overview
    └── SETUP_GUIDE.md              # Setup instructions
```

---

## 🎨 Design System

### Color Palette

#### Light Mode:
```typescript
Primary:    #2563EB (blue-600)
Background: #F3F4F6 (gray-100)
Card:       #FFFFFF (white)
Text:       #111827 (gray-900)
Border:     #E5E7EB (gray-200)
```

#### Dark Mode:
```typescript
Primary:    #3B82F6 (blue-500)
Background: #111827 (gray-900)
Card:       #1F2937 (gray-800)
Text:       #F9FAFB (gray-50)
Border:     #374151 (gray-700)
```

### Typography

**Font Family:** System font stack (from globals.css)

**Scale:**
- H1: 30px / Bold / 1.25 line-height
- H2: 24px / Bold / 1.3 line-height
- H3: 20px / Semibold / 1.4 line-height
- H4: 18px / Semibold / 1.5 line-height
- Body: 16px / Regular / 1.5 line-height
- Small: 14px / Regular / 1.5 line-height
- Tiny: 12px / Regular / 1.5 line-height

### Spacing System

**Base:** 8px grid

```
4px   = 0.5
8px   = 1
12px  = 1.5
16px  = 2
24px  = 3
32px  = 4
48px  = 6
64px  = 8
```

**Common Uses:**
- Card padding: 24px (p-6)
- Section gaps: 24px (gap-6)
- Page margins: 32px
- Grid gaps: 24px (gap-6)
- Button padding: 16px h, 8px v (px-4 py-2)

### Border Radius

```
Small:  4px  (rounded)
Medium: 8px  (rounded-lg)
Large:  12px (rounded-xl)
Full:   9999px (rounded-full)
```

### Shadows

```typescript
// Card shadow
shadow-sm: 0 1px 2px 0 rgb(0 0 0 / 0.05)

// Elevated card
shadow-md: 0 4px 6px -1px rgb(0 0 0 / 0.1)

// Modal/Dropdown
shadow-lg: 0 10px 15px -3px rgb(0 0 0 / 0.1)
```

---

## 🧩 Components Guide

### Layout Components

#### MainLayout
**Purpose:** Main app wrapper with sidebar and header

**Props:**
```typescript
interface MainLayoutProps {
  activeRoute: string;
  pageTitle: string;
  isDarkMode: boolean;
  onNavigate: (route: string) => void;
  onToggleTheme: () => void;
  children: React.ReactNode;
}
```

**Usage:**
```tsx
<MainLayout
  activeRoute="dashboard"
  pageTitle="Dashboard"
  isDarkMode={darkMode}
  onNavigate={(route) => navigate(route)}
  onToggleTheme={() => toggleTheme()}
>
  <Dashboard />
</MainLayout>
```

#### Header
**Purpose:** Top navigation bar with title and theme toggle

**Measurements:**
- Height: 64px
- Padding: 16px horizontal
- Border bottom: 1px

#### Sidebar
**Purpose:** Left navigation menu

**Measurements:**
- Width: 256px (desktop)
- Padding: 16px
- Navigation item height: 40px

---

### Common Components

#### Card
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

**Styling:**
- Background: white (dark: gray-800)
- Border radius: 8px
- Padding: 24px
- Shadow: shadow-sm

**Usage:**
```tsx
<Card title="Analytics">
  <p>Card content</p>
</Card>
```

#### Badge
**Purpose:** Status indicators and labels

**Variants:**
- `default` - Gray
- `success` - Green
- `warning` - Yellow
- `danger` - Red
- `info` - Blue

**Usage:**
```tsx
<Badge variant="success">Active</Badge>
<Badge variant="danger">Critical</Badge>
```

#### Button
**Purpose:** Clickable action buttons

**Variants:**
- `primary` - Blue filled
- `secondary` - Gray outlined
- `danger` - Red filled
- `ghost` - Transparent

**Sizes:**
- `sm` - 32px height
- `md` - 40px height (default)
- `lg` - 48px height

**Usage:**
```tsx
<Button variant="primary" size="md" onClick={handleClick}>
  Save Changes
</Button>
```

#### HealthGauge
**Purpose:** Circular progress indicator for health scores

**Props:**
```typescript
interface HealthGaugeProps {
  score: number;      // 0-100
  size?: number;      // diameter in px (default: 150)
  label?: string;
}
```

**Color Coding:**
- 0-40: Red (Danger)
- 41-70: Yellow (Warning)
- 71-100: Green (Success)

---

### Chart Components

All charts use **Recharts** library.

#### Common Props:
```typescript
interface ChartProps {
  data: any[];
  width?: number | string;
  height?: number;
  colors?: string[];
}
```

#### PieChart
**Usage:**
```tsx
<PieChart
  data={[
    { name: 'Category A', value: 400 },
    { name: 'Category B', value: 300 }
  ]}
  height={300}
/>
```

#### BarChart, LineChart, AreaChart
Similar API to PieChart.

**Responsive:**
```tsx
<ResponsiveContainer width="100%" height={300}>
  <BarChart data={data}>
    {/* chart config */}
  </BarChart>
</ResponsiveContainer>
```

---

### Table Components

#### DataTable
**Purpose:** Reusable data table with sorting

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
}
```

**Usage:**
```tsx
<DataTable
  columns={[
    { key: 'name', label: 'Name', sortable: true },
    { key: 'status', label: 'Status', render: (val) => <Badge>{val}</Badge> }
  ]}
  data={customers}
  onRowClick={(customer) => viewCustomer(customer)}
/>
```

---

## 🔄 State Management

### App-Level State (App.tsx)

**State Variables:**
```typescript
// Routing
const [activeRoute, setActiveRoute] = useLocalStorage("linkdb-active-route", "dashboard");

// Theme
const [isDarkMode, setIsDarkMode] = useLocalStorage("linkdb-theme", false);

// Selected customer (for analysis page)
const [selectedCustomer, setSelectedCustomer] = useState<any>(null);

// Modals
const [showShortcutsHelp, setShowShortcutsHelp] = useState(false);
```

### Component-Level State

**Example (CustomerAnalysis.tsx):**
```typescript
const [activeTab, setActiveTab] = useState("overview");
const [sortConfig, setSortConfig] = useState({ key: '', direction: 'asc' });
```

### Persistent State (localStorage)

**Using useLocalStorage hook:**
```typescript
const [value, setValue] = useLocalStorage("key", defaultValue);

// Automatically syncs with localStorage
setValue(newValue); // Saves to localStorage
```

**Keys used:**
- `linkdb-theme`: boolean (dark mode)
- `linkdb-active-route`: string (current page)

**Future expandable:**
- `linkdb-filters`: Object (saved filters)
- `linkdb-favorites`: Array (favorite customers)
- `linkdb-settings`: Object (user preferences)

---

## 🧭 Routing & Navigation

### Current Implementation

**Client-side routing** using state (no React Router yet)

**Routes:**
```typescript
const routes = [
  'dashboard',
  'customers',
  'customer-analysis',
  'link-explorer',
  'competitive',
  'ai-chat',
  'settings'
];
```

### Navigation Flow

1. User clicks sidebar item
2. `onNavigate(route)` called
3. `setActiveRoute(route)` updates state
4. Conditional rendering shows new page
5. Page transition animation plays
6. Breadcrumbs update
7. Scroll to top

### Keyboard Navigation

**Shortcuts:**
```typescript
Cmd/Ctrl + 1-7  → Navigate to page
```

### Deep Linking (Future)

To add URL routing, integrate **React Router:**

```tsx
import { BrowserRouter, Routes, Route } from 'react-router-dom';

<BrowserRouter>
  <Routes>
    <Route path="/" element={<Dashboard />} />
    <Route path="/customers" element={<CustomerList />} />
    <Route path="/customers/:id" element={<CustomerAnalysis />} />
    // etc.
  </Routes>
</BrowserRouter>
```

---

## 🎨 Styling Guidelines

### Tailwind CSS Usage

**DO:**
```tsx
✅ Use Tailwind utility classes
✅ Use dark: prefix for dark mode
✅ Use responsive prefixes (sm:, md:, lg:)
✅ Follow spacing system (p-4, gap-6, etc.)

// Good
<div className="p-6 bg-white dark:bg-gray-800 rounded-lg">
```

**DON'T:**
```tsx
❌ Don't override typography (text-2xl, font-bold) unless specifically requested
❌ Don't use arbitrary values ([14px]) unless necessary
❌ Don't use inline styles (use Tailwind instead)

// Bad
<div style={{ padding: '24px' }}>  // Use p-6 instead
```

### Responsive Design

**Breakpoints:**
```typescript
sm:  640px   // Tablet
md:  768px   // Small desktop
lg:  1024px  // Desktop
xl:  1280px  // Large desktop
```

**Responsive Pattern:**
```tsx
<div className="
  grid 
  grid-cols-1        // Mobile: 1 column
  md:grid-cols-2     // Tablet: 2 columns
  lg:grid-cols-4     // Desktop: 4 columns
  gap-6
">
```

### Component Styling

**Consistent pattern:**
```tsx
<div className="
  bg-white dark:bg-gray-800           // Background
  border border-gray-200 dark:border-gray-700  // Border
  rounded-lg                           // Border radius
  p-6                                  // Padding
  shadow-sm                            // Shadow
">
```

---

## 🌓 Dark Mode

### Implementation

**Global dark mode** using Tailwind's `dark:` variant.

**Activation:**
```typescript
// Add class to <html>
document.documentElement.classList.add('dark');

// Remove class
document.documentElement.classList.remove('dark');
```

**In App.tsx:**
```typescript
useEffect(() => {
  if (isDarkMode) {
    document.documentElement.classList.add("dark");
  } else {
    document.documentElement.classList.remove("dark");
  }
}, [isDarkMode]);
```

### Styling for Dark Mode

**Pattern:**
```tsx
<div className="
  bg-gray-100 dark:bg-gray-900        // Background
  text-gray-900 dark:text-gray-100    // Text
  border-gray-200 dark:border-gray-700 // Border
">
```

**Chart Colors (Dark Mode):**
```typescript
const chartColors = isDarkMode 
  ? ['#60A5FA', '#34D399', '#FBBF24', '#F87171']  // Lighter
  : ['#3B82F6', '#10B981', '#F59E0B', '#EF4444']; // Standard
```

### Testing Dark Mode

1. Click theme toggle in header
2. Press `Cmd/Ctrl + /`
3. Preference saves to localStorage
4. Verify all components look good in both modes

---

## ✅ Best Practices

### TypeScript

**DO:**
```typescript
✅ Define interfaces for props
✅ Use strict type checking
✅ Avoid 'any' (use specific types)
✅ Export types from components

interface ButtonProps {
  variant: 'primary' | 'secondary';
  size?: 'sm' | 'md' | 'lg';
  onClick: () => void;
  children: React.ReactNode;
}
```

### Component Structure

**DO:**
```tsx
✅ Single responsibility principle
✅ Reusable and composable
✅ Props for customization
✅ JSDoc comments

/**
 * Button component with multiple variants
 * @component
 */
export default function Button({ variant, children }: ButtonProps) {
  // Implementation
}
```

### Performance

**DO:**
```typescript
✅ Use React.memo for expensive components
✅ Avoid inline functions in render
✅ Use useCallback for event handlers
✅ Lazy load pages/components if needed

const MemoizedChart = React.memo(PieChart);
```

### Accessibility

**DO:**
```tsx
✅ Use semantic HTML
✅ Add ARIA labels
✅ Keyboard navigation support
✅ Focus management

<nav aria-label="Main navigation">
<button aria-label="Toggle theme">
```

---

## 🚀 Adding New Features

### Adding a New Page

1. **Create page component:**
```tsx
// /components/pages/NewPage.tsx
export default function NewPage() {
  return (
    <div>
      <h1>New Page</h1>
    </div>
  );
}
```

2. **Add route to App.tsx:**
```tsx
import NewPage from "./components/pages/NewPage";

// Add to pageTitles
const pageTitles = {
  // ...
  "new-page": "New Page"
};

// Add to render logic
{activeRoute === "new-page" && <NewPage />}
```

3. **Add to Sidebar:**
```tsx
// components/layout/Sidebar.tsx
{
  route: "new-page",
  label: "New Page",
  icon: <IconName className="w-5 h-5" />
}
```

4. **Add keyboard shortcut (optional):**
```tsx
// App.tsx - ROUTE_MAP in useKeyboardShortcuts
'8': 'new-page'
```

### Adding a New Component

1. **Create component file:**
```tsx
// /components/common/NewComponent.tsx
interface NewComponentProps {
  // Define props
}

/**
 * NewComponent description
 * @component
 */
export default function NewComponent({ }: NewComponentProps) {
  return <div>...</div>;
}
```

2. **Import and use:**
```tsx
import NewComponent from "./components/common/NewComponent";

<NewComponent prop="value" />
```

### Adding a Chart

**Use Recharts:**
```tsx
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis } from 'recharts';

<ResponsiveContainer width="100%" height={300}>
  <BarChart data={data}>
    <XAxis dataKey="name" />
    <YAxis />
    <Bar dataKey="value" fill="#3B82F6" />
  </BarChart>
</ResponsiveContainer>
```

---

## 🔧 Common Patterns

### Conditional Rendering

```tsx
// Show component if condition is true
{isVisible && <Component />}

// Show one of two components
{isDarkMode ? <DarkIcon /> : <LightIcon />}

// Show with ternary
{loading ? <Spinner /> : <Content />}
```

### Event Handling

```tsx
// Arrow function (avoid inline if possible)
const handleClick = () => {
  // Handle event
};

<button onClick={handleClick}>Click</button>

// With parameters
<button onClick={() => handleItemClick(item.id)}>
```

### Mapping Data

```tsx
// Map array to components
{items.map((item) => (
  <div key={item.id}>
    {item.name}
  </div>
))}

// With index (only if no unique ID)
{items.map((item, index) => (
  <div key={index}>...</div>
))}
```

### Styled Variants

```tsx
// Using object lookup
const variants = {
  primary: 'bg-blue-600 text-white',
  secondary: 'bg-gray-200 text-gray-900',
  danger: 'bg-red-600 text-white'
};

<button className={variants[variant]}>
```

---

## 📚 Additional Resources

- **Design Spec:** See `/styles/design_prompt.md`
- **Component API:** See `COMPONENT_API.md`
- **Tailwind Reference:** See `TAILWIND_REFERENCE.md`
- **Architecture:** See `ARCHITECTURE.md`
- **Setup Guide:** See `SETUP_GUIDE.md`

---

## 🤝 Contributing

### Code Style

- Use TypeScript
- Follow existing patterns
- Add JSDoc comments
- Test dark mode
- Ensure responsive

### Commit Messages

```
feat: Add new feature
fix: Fix bug
docs: Update documentation
style: Code formatting
refactor: Code refactoring
```

---

## 🎉 Summary

LinkDB GUI is a professional, production-ready SEO dashboard with:
- ✅ 7 complete pages
- ✅ 30+ reusable components
- ✅ Dark mode support
- ✅ Responsive design
- ✅ Keyboard shortcuts
- ✅ Smooth animations
- ✅ TypeScript throughout
- ✅ Comprehensive documentation

**Happy coding! 🚀**
