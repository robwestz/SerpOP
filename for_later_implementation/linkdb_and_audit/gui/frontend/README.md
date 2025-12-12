# LinkDB Analytics Frontend

Professional SEO Link Analysis Dashboard - Frontend Application

## 🚀 Tech Stack

- **React 18** - UI library
- **TypeScript** - Type safety
- **Vite** - Build tool
- **React Router v6** - Routing
- **React Query (TanStack)** - Server state management
- **Zustand** - Client state management
- **Tailwind CSS** - Styling
- **Recharts** - Data visualization
- **Axios** - HTTP client
- **date-fns** - Date utilities
- **Lucide React** - Icons

## 📁 Project Structure

```
gui/frontend/
├── src/
│   ├── components/     # Reusable UI components
│   │   ├── common/    # Generic components
│   │   ├── layout/    # Layout components
│   │   ├── charts/    # Chart components
│   │   └── ...
│   ├── pages/         # Page components
│   ├── services/      # API service layer
│   ├── hooks/         # Custom React hooks
│   ├── store/         # Zustand stores
│   ├── types/         # TypeScript types
│   ├── utils/         # Utility functions
│   ├── App.tsx        # Main app component
│   ├── main.tsx       # Entry point
│   └── index.css      # Global styles
├── public/            # Static assets
└── ...config files
```

## 🛠️ Setup & Installation

### Prerequisites

- Node.js 18+ and npm
- Backend API running on `http://localhost:8000`

### Installation

```bash
# Install dependencies
npm install

# Create .env file from example
cp .env.example .env

# Start development server
npm run dev
```

The app will be available at `http://localhost:5173`

## 📜 Available Scripts

```bash
# Development
npm run dev          # Start dev server with hot reload

# Building
npm run build        # Build for production
npm run preview      # Preview production build

# Code Quality
npm run lint         # Run ESLint
npm run type-check   # Run TypeScript compiler check
```

## 🔧 Configuration

### Environment Variables

Create a `.env` file in the root directory:

```env
VITE_API_BASE_URL=http://localhost:8000/api/v1
VITE_APP_NAME=LinkDB Analytics
VITE_APP_VERSION=2.0.0
```

### Backend Integration

The frontend expects a FastAPI backend running on port 8000. Vite proxy is configured to forward `/api` requests to the backend.

**Proxy Configuration** (vite.config.ts):
```typescript
server: {
  proxy: {
    '/api': {
      target: 'http://localhost:8000',
      changeOrigin: true,
    },
  },
}
```

## 📡 API Integration

### Services Layer

All API calls are centralized in the `src/services/` directory:

- `api.ts` - Base Axios client with interceptors
- `customers.ts` - Customer-related endpoints
- `links.ts` - Links/backlinks endpoints
- `dashboard.ts` - Dashboard metrics endpoints
- `analysis.ts` - Analysis and comparison endpoints

### React Query

Server state is managed with React Query (TanStack Query):

- 5-minute cache time (matches backend cache)
- Automatic background refetching
- Optimistic updates for mutations
- Query invalidation on data changes

### Zustand Stores

Client state is managed with Zustand:

- `filterStore` - Search, pagination, date filters
- `uiStore` - Theme, sidebar, modals
- `projectStore` - Selected customer/project

## 🎨 Styling

### Tailwind CSS

The project uses Tailwind CSS with custom configuration:

- Custom color palette (primary blue)
- Dark mode support (`class` strategy)
- Custom shadows and animations
- Responsive breakpoints

### Dark Mode

Dark mode is controlled via the `useUIStore`:

```typescript
const { isDarkMode, toggleTheme } = useUIStore();
```

Theme preference is persisted in localStorage.

## 🧩 Path Aliases

TypeScript path aliases are configured for cleaner imports:

```typescript
import { Button } from '@components/common/Button';
import { useCustomers } from '@hooks/useCustomers';
import { customerService } from '@services/customers';
import type { Customer } from '@types/customer';
import { formatDate } from '@utils/formatters';
```

## 📄 Pages

- `/dashboard` - Overview metrics and activity
- `/customers` - Customer list with search/filters
- `/customers/:id` - Customer detail and analysis
- `/links` - Link explorer with advanced filtering
- `/analysis` - Cross-customer analysis (future)
- `/competitive` - Competitive benchmarking
- `/ai-chat` - AI assistant
- `/settings` - User preferences

## 🔑 Key Features

### Real-time Data

- React Query handles caching and background updates
- 5-minute stale time matches backend cache
- Automatic refetch on window focus (optional)

### Advanced Filtering

- Date range filtering (YYYY-MM format)
- Full-text search with debounce
- Multi-column sorting
- Pagination with configurable page size

### Responsive Design

- Mobile-first approach
- Breakpoints: 640px (sm), 768px (md), 1024px (lg), 1280px (xl)
- Collapsible sidebar on mobile
- Responsive tables with horizontal scroll

### Accessibility

- Semantic HTML5 elements
- ARIA labels where needed
- Keyboard navigation support
- Focus indicators
- Screen reader friendly

## 🧪 Development Guidelines

### TypeScript

- Strict mode enabled
- No `any` types (use `unknown` if needed)
- Explicit return types for functions
- Proper interface/type definitions

### React Best Practices

- Functional components only
- Custom hooks for reusable logic
- Proper dependency arrays in hooks
- Error boundaries for error handling
- Memoization where beneficial

### Code Style

- ESLint configuration included
- Consistent naming conventions:
  - Components: PascalCase
  - Files: PascalCase for components
  - Variables/functions: camelCase
  - Constants: UPPER_SNAKE_CASE

## 🚢 Production Build

```bash
# Build for production
npm run build

# Preview production build locally
npm run preview
```

Build output goes to `dist/` directory.

### Build Optimizations

- Code splitting by route
- Tree shaking for unused code
- Asset optimization
- Source maps for debugging

## 🐛 Troubleshooting

### Backend Connection Issues

1. Ensure backend is running on port 8000
2. Check CORS configuration in backend
3. Verify `.env` file has correct API URL
4. Check browser console for network errors

### Build Errors

1. Clear node_modules and reinstall: `rm -rf node_modules && npm install`
2. Clear Vite cache: `rm -rf node_modules/.vite`
3. Check TypeScript errors: `npm run type-check`

### Performance Issues

1. Check React Query DevTools for excessive refetching
2. Verify staleTime is set appropriately
3. Use React DevTools Profiler to identify slow components

## 📚 Documentation

- [React Query Docs](https://tanstack.com/query/latest)
- [Zustand Docs](https://docs.pmnd.rs/zustand)
- [Tailwind CSS Docs](https://tailwindcss.com/docs)
- [Vite Docs](https://vitejs.dev/)

## 🤝 Contributing

1. Follow existing code structure and naming conventions
2. Write TypeScript with strict types
3. Test all changes locally
4. Ensure build passes: `npm run build`
5. Check types: `npm run type-check`

## 📄 License

Copyright © 2024 LinkDB Analytics
