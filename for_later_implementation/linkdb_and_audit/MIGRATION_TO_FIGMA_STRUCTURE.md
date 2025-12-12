# 🚀 Migration till Figma Export Structure - Steg-för-Steg Plan

## 📋 ÖVERSIKT

**Mål:** Refaktorera befintlig LinkDB frontend till struktur enligt `FIGMA_EXPORT_PROMPT.md`

**Strategi:** Inkrementell migration i 10 faser, varje del kan bockas av

**Nuvarande struktur:** React app i root med `/components`, `/hooks`, etc.  
**Målstruktur:** `gui/frontend/src/` med services, store, types enligt guiden

---

## 🎯 MIGRATION ROADMAP

```
Phase 1: Project Setup & Structure          ✓ Bockas av när klar
Phase 2: TypeScript Types Migration         ✓ Bockas av när klar  
Phase 3: API Services Layer                 ✓ Bockas av när klar
Phase 4: State Management (Zustand)         ✓ Bockas av när klar
Phase 5: Custom Hooks Migration             ✓ Bockas av när klar
Phase 6: Utils & Helpers                    ✓ Bockas av när klar
Phase 7: Components Migration               ✓ Bockas av när klar
Phase 8: Pages Migration                    ✓ Bockas av när klar
Phase 9: Routing & App Setup                ✓ Bockas av när klar
Phase 10: Testing & Verification            ✓ Bockas av när klar
```

---

## 📦 PHASE 1: PROJECT SETUP & STRUCTURE

**Mål:** Skapa `gui/frontend/` struktur och konfigurera build-verktyg

### 1.1 Skapa Folder-struktur ✓
```bash
gui/
├── backend/              # Befintlig FastAPI backend
│   ├── app_optimized.py
│   └── ...
└── frontend/             # NY FRONTEND
    ├── src/
    │   ├── components/
    │   │   ├── common/
    │   │   ├── layout/
    │   │   ├── charts/
    │   │   ├── dashboard/
    │   │   ├── customer/
    │   │   ├── analysis/
    │   │   └── filters/
    │   ├── pages/
    │   ├── services/
    │   ├── hooks/
    │   ├── store/
    │   ├── types/
    │   ├── utils/
    │   ├── App.tsx
    │   ├── main.tsx
    │   └── index.css
    ├── public/
    ├── package.json
    ├── tsconfig.json
    ├── vite.config.ts
    ├── tailwind.config.js
    ├── postcss.config.js
    └── .env
```

**Tasks:**
- [ ] Skapa `gui/` root folder
- [ ] Skapa `gui/frontend/` folder
- [ ] Skapa `gui/frontend/src/` med alla sub-folders
- [ ] Skapa `gui/frontend/public/` för assets

---

### 1.2 package.json Setup ✓

**Fil:** `gui/frontend/package.json`

```json
{
  "name": "linkdb-frontend",
  "version": "2.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview",
    "lint": "eslint . --ext ts,tsx",
    "type-check": "tsc --noEmit"
  },
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-router-dom": "^6.20.0",
    "@tanstack/react-query": "^5.12.0",
    "axios": "^1.6.2",
    "zustand": "^4.4.7",
    "recharts": "^2.10.3",
    "date-fns": "^3.0.0",
    "lucide-react": "^0.294.0",
    "clsx": "^2.0.0",
    "motion": "^10.16.0"
  },
  "devDependencies": {
    "@types/react": "^18.2.43",
    "@types/react-dom": "^18.2.17",
    "@typescript-eslint/eslint-plugin": "^6.14.0",
    "@typescript-eslint/parser": "^6.14.0",
    "@vitejs/plugin-react": "^4.2.1",
    "autoprefixer": "^10.4.16",
    "eslint": "^8.55.0",
    "eslint-plugin-react-hooks": "^4.6.0",
    "postcss": "^8.4.32",
    "tailwindcss": "^3.3.6",
    "typescript": "^5.3.3",
    "vite": "^5.0.8"
  }
}
```

**Tasks:**
- [ ] Skapa package.json med exakt dessa dependencies
- [ ] Kör `npm install`
- [ ] Verifiera att alla packages installeras utan errors

---

### 1.3 TypeScript Configuration ✓

**Fil:** `gui/frontend/tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "baseUrl": ".",
    "paths": {
      "@/*": ["./src/*"],
      "@components/*": ["./src/components/*"],
      "@pages/*": ["./src/pages/*"],
      "@services/*": ["./src/services/*"],
      "@hooks/*": ["./src/hooks/*"],
      "@store/*": ["./src/store/*"],
      "@types/*": ["./src/types/*"],
      "@utils/*": ["./src/utils/*"]
    }
  },
  "include": ["src"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

**Tasks:**
- [ ] Skapa tsconfig.json
- [ ] Skapa tsconfig.node.json för Vite
- [ ] Verifiera path aliases fungerar

---

### 1.4 Vite Configuration ✓

**Fil:** `gui/frontend/vite.config.ts`

```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@components': path.resolve(__dirname, './src/components'),
      '@pages': path.resolve(__dirname, './src/pages'),
      '@services': path.resolve(__dirname, './src/services'),
      '@hooks': path.resolve(__dirname, './src/hooks'),
      '@store': path.resolve(__dirname, './src/store'),
      '@types': path.resolve(__dirname, './src/types'),
      '@utils': path.resolve(__dirname, './src/utils'),
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
});
```

**Tasks:**
- [ ] Skapa vite.config.ts
- [ ] Konfigurera path aliases
- [ ] Konfigurera proxy till backend (port 8000)
- [ ] Testa att dev server startar

---

### 1.5 Tailwind Configuration ✓

**Fil:** `gui/frontend/tailwind.config.js`

```javascript
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#eff6ff',
          100: '#dbeafe',
          200: '#bfdbfe',
          300: '#93c5fd',
          400: '#60a5fa',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
          800: '#1e40af',
          900: '#1e3a8a',
        },
      },
      boxShadow: {
        'card': '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)',
        'hover': '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
      },
    },
  },
  plugins: [],
}
```

**Tasks:**
- [ ] Skapa tailwind.config.js
- [ ] Skapa postcss.config.js
- [ ] Verifiera Tailwind fungerar i dev mode

---

### 1.6 Environment Variables ✓

**Fil:** `gui/frontend/.env`

```env
VITE_API_BASE_URL=http://localhost:8000/api/v1
VITE_APP_NAME=LinkDB Analytics
VITE_APP_VERSION=2.0.0
```

**Fil:** `gui/frontend/.env.example`

```env
VITE_API_BASE_URL=http://localhost:8000/api/v1
VITE_APP_NAME=LinkDB Analytics
VITE_APP_VERSION=2.0.0
```

**Tasks:**
- [ ] Skapa .env fil
- [ ] Skapa .env.example
- [ ] Lägg till .env i .gitignore
- [ ] Dokumentera environment variables

---

### 1.7 Global Styles ✓

**Fil:** `gui/frontend/src/index.css`

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

* {
  box-sizing: border-box;
}

html,
body {
  margin: 0;
  padding: 0;
  overflow-x: hidden;
  max-width: 100vw;
}

#root {
  overflow-x: hidden;
  max-width: 100vw;
}

/* Typography defaults */
h1 {
  @apply text-3xl font-bold;
}

h2 {
  @apply text-2xl font-semibold;
}

h3 {
  @apply text-xl font-semibold;
}

/* Custom scrollbar */
.scrollbar-hide::-webkit-scrollbar {
  display: none;
}

.scrollbar-hide {
  -ms-overflow-style: none;
  scrollbar-width: none;
}
```

**Tasks:**
- [ ] Skapa index.css med Tailwind imports
- [ ] Kopiera befintliga global styles
- [ ] Lägg till dark mode variables
- [ ] Verifiera styles laddas korrekt

---

## ✅ PHASE 1 CHECKLIST

- [ ] Alla folders skapade enligt struktur
- [ ] package.json skapad med alla dependencies
- [ ] npm install körts framgångsrikt
- [ ] tsconfig.json konfigurerad med path aliases
- [ ] vite.config.ts konfigurerad med proxy
- [ ] tailwind.config.js konfigurerad
- [ ] .env filer skapade
- [ ] index.css med global styles
- [ ] `npm run dev` startar utan errors
- [ ] Hot reload fungerar

**Status:** ⏳ Ej påbörjad | 🔄 Pågående | ✅ Klar

---

## 📐 PHASE 2: TYPESCRIPT TYPES MIGRATION

**Mål:** Migrera alla TypeScript types till `src/types/` enligt backend API

### 2.1 API Response Types ✓

**Fil:** `gui/frontend/src/types/api.ts`

```typescript
/**
 * Core API response types matching backend
 */

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
  has_next: boolean;
  has_prev: boolean;
}

export interface PaginationParams {
  page?: number;
  page_size?: number;
}

export interface DateRangeFilter {
  from_date?: string;  // YYYY-MM format
  to_date?: string;    // YYYY-MM format
}

export interface SortParams {
  sort_by?: string;
  sort_order?: 'asc' | 'desc';
}

export interface SearchParams {
  search?: string;
}

export type FilterParams = PaginationParams & DateRangeFilter & SortParams & SearchParams;

export interface ApiError {
  message: string;
  status: number;
  errors?: Record<string, string[]>;
}
```

**Tasks:**
- [ ] Skapa src/types/api.ts
- [ ] Definiera PaginatedResponse<T>
- [ ] Definiera alla filter interfaces
- [ ] Exportera alla types

---

### 2.2 Customer Types ✓

**Fil:** `gui/frontend/src/types/customer.ts`

```typescript
/**
 * Customer-related types matching backend models
 */

export interface Customer {
  customer_id: number;
  canonical_root: string;
  brand: string;
  total_links: number;
}

export interface CustomerStats {
  customer_id: number;
  total_links: number;
  unique_publishers: number;
  date_range: {
    first_published: string;
    last_published: string;
  };
  avg_links_per_month: number;
}

export interface CustomerListItem extends Customer {
  health?: number;
  status?: 'active' | 'warning' | 'danger';
  last_activity?: string;
}
```

**Tasks:**
- [ ] Skapa src/types/customer.ts
- [ ] Kopiera Customer interface från ProjectSelector
- [ ] Lägg till CustomerStats
- [ ] Lägg till CustomerListItem
- [ ] Matcha exakt med backend response

---

### 2.3 Link Types ✓

**Fil:** `gui/frontend/src/types/link.ts`

```typescript
/**
 * Link/Backlink types matching backend
 */

export interface Link {
  id: number;
  customer_id: number;
  canonical_root: string;
  brand: string;
  pub_domain: string;
  target_url: string;
  anchor_text: string;
  published_at: string;  // ISO date string
  inserted_at: string;   // ISO date string
}

export interface LinkFilters {
  pub_domain?: string;
  target_url?: string;
  anchor_text?: string;
  from_date?: string;
  to_date?: string;
}

export interface LinkStats {
  total: number;
  unique_domains: number;
  unique_targets: number;
  date_range: {
    earliest: string;
    latest: string;
  };
}
```

**Tasks:**
- [ ] Skapa src/types/link.ts
- [ ] Definiera Link interface
- [ ] Definiera LinkFilters
- [ ] Lägg till LinkStats
- [ ] Matcha backend response format

---

### 2.4 Analysis Types ✓

**Fil:** `gui/frontend/src/types/analysis.ts`

```typescript
/**
 * Analysis and metrics types
 */

export interface GrowthData {
  month: string;      // YYYY-MM format
  count: number;
  cumulative: number;
}

export interface TopPublisher {
  pub_domain: string;
  link_count: number;
  percentage: number;
}

export interface TopAnchor {
  anchor_text: string;
  count: number;
  percentage?: number;
}

export interface TopTarget {
  target_url: string;
  link_count: number;
  percentage?: number;
}

export interface CustomerAnalysis {
  customer_id: number;
  brand: string;
  canonical_root: string;
  growth_data: GrowthData[];
  top_publishers: TopPublisher[];
  top_anchors: TopAnchor[];
  top_targets?: TopTarget[];
  monthly_breakdown: Array<{
    month: string;
    count: number;
  }>;
}

export interface AnchorDistribution {
  anchor_text: string;
  count: number;
  percentage: number;
}

export interface DomainQuality {
  domain: string;
  domain_authority?: number;
  spam_score?: number;
  link_count: number;
}

export interface TemporalPattern {
  period: string;
  links: number;
  trend: 'up' | 'down' | 'stable';
}
```

**Tasks:**
- [ ] Skapa src/types/analysis.ts
- [ ] Definiera alla analysis interfaces
- [ ] Matcha CustomerAnalysis från backend
- [ ] Lägg till extra analysis types
- [ ] Exportera alla types

---

### 2.5 Dashboard Types ✓

**Fil:** `gui/frontend/src/types/dashboard.ts`

```typescript
/**
 * Dashboard metrics and activity types
 */

export interface DashboardMetrics {
  total_customers: number;
  total_links: number;
  total_publishers: number;
  total_domains: number;
  avg_links_per_customer: number;
  growth_last_month: number;
  growth_percentage: number;
}

export interface ActivityItem {
  id: string;
  type: 'new_link' | 'new_customer' | 'milestone' | 'alert';
  title: string;
  description: string;
  timestamp: string;
  customer?: string;
  metadata?: Record<string, any>;
}

export interface QuickStat {
  label: string;
  value: number | string;
  change?: number;
  trend?: 'up' | 'down' | 'stable';
  icon?: string;
}
```

**Tasks:**
- [ ] Skapa src/types/dashboard.ts
- [ ] Definiera DashboardMetrics
- [ ] Definiera ActivityItem
- [ ] Definiera QuickStat
- [ ] Matcha backend metrics format

---

### 2.6 Index Exports ✓

**Fil:** `gui/frontend/src/types/index.ts`

```typescript
/**
 * Central export point for all types
 */

export * from './api';
export * from './customer';
export * from './link';
export * from './analysis';
export * from './dashboard';

// Re-export commonly used types for convenience
export type {
  PaginatedResponse,
  PaginationParams,
  DateRangeFilter,
  FilterParams,
} from './api';

export type {
  Customer,
  CustomerStats,
  CustomerListItem,
} from './customer';

export type {
  Link,
  LinkFilters,
  LinkStats,
} from './link';

export type {
  CustomerAnalysis,
  GrowthData,
  TopPublisher,
  TopAnchor,
} from './analysis';

export type {
  DashboardMetrics,
  ActivityItem,
} from './dashboard';
```

**Tasks:**
- [ ] Skapa src/types/index.ts
- [ ] Exportera alla types från sub-files
- [ ] Skapa convenience re-exports
- [ ] Verifiera imports fungerar

---

## ✅ PHASE 2 CHECKLIST

- [ ] api.ts skapad med alla core types
- [ ] customer.ts skapad med customer types
- [ ] link.ts skapad med link types
- [ ] analysis.ts skapad med analysis types
- [ ] dashboard.ts skapad med dashboard types
- [ ] index.ts skapad med alla exports
- [ ] Alla types matchar backend API exakt
- [ ] TypeScript compilation fungerar
- [ ] Inga type errors i IDE

**Status:** ⏳ Ej påbörjad | 🔄 Pågående | ✅ Klar

---

## 🔌 PHASE 3: API SERVICES LAYER

**Mål:** Skapa API service layer för backend integration

### 3.1 Base API Client ✓

**Fil:** `gui/frontend/src/services/api.ts`

```typescript
import axios, { AxiosError, AxiosInstance, AxiosRequestConfig } from 'axios';
import type { ApiError } from '@types/api';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

class ApiClient {
  private instance: AxiosInstance;

  constructor() {
    this.instance = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Content-Type': 'application/json',
      },
      timeout: 30000,
    });

    this.setupInterceptors();
  }

  private setupInterceptors() {
    // Request interceptor
    this.instance.interceptors.request.use(
      (config) => {
        // Add auth token here when implemented
        // const token = localStorage.getItem('auth_token');
        // if (token) {
        //   config.headers.Authorization = `Bearer ${token}`;
        // }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor
    this.instance.interceptors.response.use(
      (response) => response,
      (error: AxiosError<ApiError>) => {
        // Handle common errors
        if (error.response?.status === 404) {
          console.error('Resource not found:', error.config?.url);
        } else if (error.response?.status === 500) {
          console.error('Server error:', error.response.data?.message);
        } else if (error.response?.status === 400) {
          console.error('Bad request:', error.response.data?.errors);
        }

        return Promise.reject(this.normalizeError(error));
      }
    );
  }

  private normalizeError(error: AxiosError<ApiError>): ApiError {
    if (error.response) {
      return {
        message: error.response.data?.message || error.message,
        status: error.response.status,
        errors: error.response.data?.errors,
      };
    }

    return {
      message: error.message || 'Network error',
      status: 0,
    };
  }

  public get<T>(url: string, config?: AxiosRequestConfig) {
    return this.instance.get<T>(url, config);
  }

  public post<T>(url: string, data?: any, config?: AxiosRequestConfig) {
    return this.instance.post<T>(url, data, config);
  }

  public put<T>(url: string, data?: any, config?: AxiosRequestConfig) {
    return this.instance.put<T>(url, data, config);
  }

  public patch<T>(url: string, data?: any, config?: AxiosRequestConfig) {
    return this.instance.patch<T>(url, data, config);
  }

  public delete<T>(url: string, config?: AxiosRequestConfig) {
    return this.instance.delete<T>(url, config);
  }
}

export const api = new ApiClient();
```

**Tasks:**
- [ ] Skapa src/services/api.ts
- [ ] Implementera ApiClient class
- [ ] Konfigurera axios instance
- [ ] Lägg till request interceptor
- [ ] Lägg till response interceptor
- [ ] Implementera error normalization
- [ ] Exportera api singleton

---

### 3.2 Customer Service ✓

**Fil:** `gui/frontend/src/services/customers.ts`

```typescript
import { api } from './api';
import type {
  PaginatedResponse,
  PaginationParams,
  DateRangeFilter,
  Customer,
  CustomerStats,
  CustomerAnalysis,
  Link,
} from '@types';

export const customerService = {
  /**
   * Get all customers with pagination
   */
  getAll: async (params?: PaginationParams) => {
    const { data } = await api.get<PaginatedResponse<Customer>>('/customers', {
      params,
    });
    return data;
  },

  /**
   * Get single customer by ID
   */
  getById: async (id: number) => {
    const { data } = await api.get<Customer>(`/customers/${id}`);
    return data;
  },

  /**
   * Get customer statistics
   */
  getStats: async (id: number, filters?: DateRangeFilter) => {
    const { data } = await api.get<CustomerStats>(`/customers/${id}/stats`, {
      params: filters,
    });
    return data;
  },

  /**
   * Get customer's backlinks
   */
  getLinks: async (
    id: number,
    params?: PaginationParams & DateRangeFilter
  ) => {
    const { data } = await api.get<PaginatedResponse<Link>>(
      `/customers/${id}/links`,
      { params }
    );
    return data;
  },

  /**
   * Get customer analysis (growth, publishers, anchors)
   */
  getAnalysis: async (id: number, filters?: DateRangeFilter) => {
    const { data } = await api.get<CustomerAnalysis>(
      `/customers/${id}/analysis`,
      { params: filters }
    );
    return data;
  },
};
```

**Tasks:**
- [ ] Skapa src/services/customers.ts
- [ ] Implementera getAll method
- [ ] Implementera getById method
- [ ] Implementera getStats method
- [ ] Implementera getLinks method
- [ ] Implementera getAnalysis method
- [ ] Lägg till JSDoc comments
- [ ] Exportera customerService

---

### 3.3 Links Service ✓

**Fil:** `gui/frontend/src/services/links.ts`

```typescript
import { api } from './api';
import type {
  PaginatedResponse,
  FilterParams,
  Link,
  LinkStats,
} from '@types';

export const linksService = {
  /**
   * Get all links with filtering
   */
  getAll: async (params?: FilterParams) => {
    const { data } = await api.get<PaginatedResponse<Link>>('/links', {
      params,
    });
    return data;
  },

  /**
   * Get single link by ID
   */
  getById: async (id: number) => {
    const { data } = await api.get<Link>(`/links/${id}`);
    return data;
  },

  /**
   * Get links statistics
   */
  getStats: async (filters?: FilterParams) => {
    const { data } = await api.get<LinkStats>('/links/stats', {
      params: filters,
    });
    return data;
  },

  /**
   * Create new link (future)
   */
  create: async (link: Partial<Link>) => {
    const { data } = await api.post<Link>('/links', link);
    return data;
  },

  /**
   * Update link (future)
   */
  update: async (id: number, link: Partial<Link>) => {
    const { data } = await api.put<Link>(`/links/${id}`, link);
    return data;
  },

  /**
   * Delete link (future)
   */
  delete: async (id: number) => {
    await api.delete(`/links/${id}`);
  },
};
```

**Tasks:**
- [ ] Skapa src/services/links.ts
- [ ] Implementera getAll method
- [ ] Implementera getById method
- [ ] Implementera getStats method
- [ ] Implementera create method (för framtiden)
- [ ] Implementera update method (för framtiden)
- [ ] Implementera delete method (för framtiden)
- [ ] Exportera linksService

---

### 3.4 Dashboard Service ✓

**Fil:** `gui/frontend/src/services/dashboard.ts`

```typescript
import { api } from './api';
import type { DashboardMetrics, ActivityItem } from '@types';

export const dashboardService = {
  /**
   * Get dashboard overview metrics
   */
  getMetrics: async () => {
    const { data } = await api.get<DashboardMetrics>('/dashboard/metrics');
    return data;
  },

  /**
   * Get recent activity feed
   */
  getActivity: async (limit: number = 10) => {
    const { data } = await api.get<ActivityItem[]>('/dashboard/activity', {
      params: { limit },
    });
    return data;
  },

  /**
   * Get top publishers across all customers
   */
  getTopPublishers: async (limit: number = 10) => {
    const { data } = await api.get('/dashboard/top-publishers', {
      params: { limit },
    });
    return data;
  },
};
```

**Tasks:**
- [ ] Skapa src/services/dashboard.ts
- [ ] Implementera getMetrics method
- [ ] Implementera getActivity method
- [ ] Implementera getTopPublishers method
- [ ] Exportera dashboardService

---

### 3.5 Analysis Service ✓

**Fil:** `gui/frontend/src/services/analysis.ts`

```typescript
import { api } from './api';
import type {
  DateRangeFilter,
  GrowthData,
  TopPublisher,
  TopAnchor,
} from '@types';

export const analysisService = {
  /**
   * Get growth data for specific customer
   */
  getGrowth: async (customerId: number, filters?: DateRangeFilter) => {
    const { data } = await api.get<GrowthData[]>(
      `/analysis/growth/${customerId}`,
      { params: filters }
    );
    return data;
  },

  /**
   * Compare multiple customers
   */
  compareCustomers: async (customerIds: number[], filters?: DateRangeFilter) => {
    const { data } = await api.post('/analysis/compare', {
      customer_ids: customerIds,
      ...filters,
    });
    return data;
  },

  /**
   * Get industry trends
   */
  getTrends: async (filters?: DateRangeFilter) => {
    const { data } = await api.get('/analysis/trends', {
      params: filters,
    });
    return data;
  },

  /**
   * Get anchor text distribution
   */
  getAnchorDistribution: async (
    customerId: number,
    filters?: DateRangeFilter
  ) => {
    const { data } = await api.get<TopAnchor[]>(
      `/analysis/anchors/${customerId}`,
      { params: filters }
    );
    return data;
  },
};
```

**Tasks:**
- [ ] Skapa src/services/analysis.ts
- [ ] Implementera getGrowth method
- [ ] Implementera compareCustomers method
- [ ] Implementera getTrends method
- [ ] Implementera getAnchorDistribution method
- [ ] Exportera analysisService

---

### 3.6 Service Index ✓

**Fil:** `gui/frontend/src/services/index.ts`

```typescript
/**
 * Central export point for all services
 */

export { api } from './api';
export { customerService } from './customers';
export { linksService } from './links';
export { dashboardService } from './dashboard';
export { analysisService } from './analysis';
```

**Tasks:**
- [ ] Skapa src/services/index.ts
- [ ] Exportera alla services
- [ ] Verifiera imports fungerar

---

## ✅ PHASE 3 CHECKLIST

- [ ] api.ts skapad med base client
- [ ] customers.ts skapad med alla endpoints
- [ ] links.ts skapad med alla endpoints
- [ ] dashboard.ts skapad med metrics endpoints
- [ ] analysis.ts skapad med analysis endpoints
- [ ] index.ts skapad med exports
- [ ] Alla services har TypeScript types
- [ ] Axios interceptors fungerar
- [ ] Error handling implementerat
- [ ] Test mot backend (om möjligt)

**Status:** ⏳ Ej påbörjad | 🔄 Pågående | ✅ Klar

---

## 🗄️ PHASE 4: STATE MANAGEMENT (ZUSTAND)

**Mål:** Ersätt Context API med Zustand stores

### 4.1 Filter Store ✓

**Fil:** `gui/frontend/src/store/filterStore.ts`

```typescript
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface FilterState {
  // Date range
  dateRange: {
    from_date?: string;
    to_date?: string;
  };
  
  // Search
  searchTerm: string;
  
  // Selected customer
  selectedCustomerId?: number;
  
  // Pagination
  page: number;
  pageSize: number;
  
  // Sorting
  sortBy?: string;
  sortOrder: 'asc' | 'desc';
  
  // Actions
  setDateRange: (from: string, to: string) => void;
  clearDateRange: () => void;
  setSearchTerm: (term: string) => void;
  setSelectedCustomer: (id?: number) => void;
  setPage: (page: number) => void;
  setPageSize: (size: number) => void;
  setSorting: (sortBy: string, sortOrder: 'asc' | 'desc') => void;
  resetFilters: () => void;
}

export const useFilterStore = create<FilterState>()(
  persist(
    (set) => ({
      // Initial state
      dateRange: {},
      searchTerm: '',
      selectedCustomerId: undefined,
      page: 1,
      pageSize: 50,
      sortBy: undefined,
      sortOrder: 'desc',
      
      // Actions
      setDateRange: (from_date, to_date) =>
        set({ dateRange: { from_date, to_date } }),
        
      clearDateRange: () => set({ dateRange: {} }),
      
      setSearchTerm: (searchTerm) => set({ searchTerm, page: 1 }),
      
      setSelectedCustomer: (selectedCustomerId) =>
        set({ selectedCustomerId }),
        
      setPage: (page) => set({ page }),
      
      setPageSize: (pageSize) => set({ pageSize, page: 1 }),
      
      setSorting: (sortBy, sortOrder) => set({ sortBy, sortOrder }),
      
      resetFilters: () =>
        set({
          dateRange: {},
          searchTerm: '',
          selectedCustomerId: undefined,
          page: 1,
          pageSize: 50,
          sortBy: undefined,
          sortOrder: 'desc',
        }),
    }),
    {
      name: 'linkdb-filters',
      partialize: (state) => ({
        pageSize: state.pageSize,
        sortOrder: state.sortOrder,
      }),
    }
  )
);
```

**Tasks:**
- [ ] Skapa src/store/filterStore.ts
- [ ] Implementera FilterState interface
- [ ] Implementera alla filter actions
- [ ] Lägg till persist middleware
- [ ] Testa state updates

---

### 4.2 UI Store ✓

**Fil:** `gui/frontend/src/store/uiStore.ts`

```typescript
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface UIState {
  // Theme
  isDarkMode: boolean;
  
  // Sidebar
  isSidebarCollapsed: boolean;
  isMobileMenuOpen: boolean;
  
  // Modals
  activeModal?: string;
  modalData?: any;
  
  // Loading
  isLoading: boolean;
  loadingMessage?: string;
  
  // Actions
  toggleTheme: () => void;
  setDarkMode: (isDark: boolean) => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setMobileMenuOpen: (open: boolean) => void;
  openModal: (modalId: string, data?: any) => void;
  closeModal: () => void;
  setLoading: (isLoading: boolean, message?: string) => void;
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      // Initial state
      isDarkMode: false,
      isSidebarCollapsed: false,
      isMobileMenuOpen: false,
      activeModal: undefined,
      modalData: undefined,
      isLoading: false,
      loadingMessage: undefined,
      
      // Actions
      toggleTheme: () =>
        set((state) => {
          const newDarkMode = !state.isDarkMode;
          if (newDarkMode) {
            document.documentElement.classList.add('dark');
          } else {
            document.documentElement.classList.remove('dark');
          }
          return { isDarkMode: newDarkMode };
        }),
        
      setDarkMode: (isDarkMode) => {
        if (isDarkMode) {
          document.documentElement.classList.add('dark');
        } else {
          document.documentElement.classList.remove('dark');
        }
        set({ isDarkMode });
      },
      
      toggleSidebar: () =>
        set((state) => ({ isSidebarCollapsed: !state.isSidebarCollapsed })),
        
      setSidebarCollapsed: (isSidebarCollapsed) =>
        set({ isSidebarCollapsed }),
        
      setMobileMenuOpen: (isMobileMenuOpen) => set({ isMobileMenuOpen }),
      
      openModal: (activeModal, modalData) =>
        set({ activeModal, modalData }),
        
      closeModal: () =>
        set({ activeModal: undefined, modalData: undefined }),
        
      setLoading: (isLoading, loadingMessage) =>
        set({ isLoading, loadingMessage }),
    }),
    {
      name: 'linkdb-ui',
      partialize: (state) => ({
        isDarkMode: state.isDarkMode,
        isSidebarCollapsed: state.isSidebarCollapsed,
      }),
    }
  )
);
```

**Tasks:**
- [ ] Skapa src/store/uiStore.ts
- [ ] Implementera UIState interface
- [ ] Implementera theme toggle
- [ ] Implementera sidebar state
- [ ] Implementera modal state
- [ ] Lägg till persist för preferences
- [ ] Testa state updates

---

### 4.3 Project Store ✓

**Fil:** `gui/frontend/src/store/projectStore.ts`

```typescript
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Customer } from '@types';

export interface Project {
  id: string;
  domain: string;
  brand: string;
  links: number;
  isViewAll?: boolean;
}

interface ProjectState {
  projects: Project[];
  selectedProject: Project | null;
  
  // Actions
  setProjects: (projects: Project[]) => void;
  selectProject: (project: Project | null) => void;
  updateProject: (id: string, updates: Partial<Project>) => void;
}

export const useProjectStore = create<ProjectState>()(
  persist(
    (set) => ({
      projects: [],
      selectedProject: null,
      
      setProjects: (projects) => set({ projects }),
      
      selectProject: (selectedProject) => set({ selectedProject }),
      
      updateProject: (id, updates) =>
        set((state) => ({
          projects: state.projects.map((p) =>
            p.id === id ? { ...p, ...updates } : p
          ),
        })),
    }),
    {
      name: 'linkdb-project',
      partialize: (state) => ({
        selectedProject: state.selectedProject,
      }),
    }
  )
);
```

**Tasks:**
- [ ] Skapa src/store/projectStore.ts
- [ ] Implementera ProjectState
- [ ] Implementera project selection
- [ ] Lägg till persist
- [ ] Migrera från Context API

---

### 4.4 Store Index ✓

**Fil:** `gui/frontend/src/store/index.ts`

```typescript
/**
 * Central export point for all stores
 */

export { useFilterStore } from './filterStore';
export { useUIStore } from './uiStore';
export { useProjectStore } from './projectStore';

export type { Project } from './projectStore';
```

**Tasks:**
- [ ] Skapa src/store/index.ts
- [ ] Exportera alla stores
- [ ] Exportera types
- [ ] Verifiera imports

---

## ✅ PHASE 4 CHECKLIST

- [ ] filterStore.ts skapad med alla filters
- [ ] uiStore.ts skapad med UI state
- [ ] projectStore.ts skapad med project selection
- [ ] index.ts skapad med exports
- [ ] Persist middleware konfigurerat
- [ ] LocalStorage fungerar
- [ ] State updates fungerar
- [ ] Ersatt Context API helt

**Status:** ⏳ Ej påbörjad | 🔄 Pågående | ✅ Klar

---

## 🎣 PHASE 5: CUSTOM HOOKS MIGRATION

**Mål:** Migrera och skapa React Query hooks

### 5.1 Customer Hooks ✓

**Fil:** `gui/frontend/src/hooks/useCustomers.ts`

```typescript
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { customerService } from '@services';
import type { PaginationParams, DateRangeFilter } from '@types';

/**
 * Get all customers with pagination
 */
export const useCustomers = (params?: PaginationParams) => {
  return useQuery({
    queryKey: ['customers', params],
    queryFn: () => customerService.getAll(params),
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: 2,
  });
};

/**
 * Get single customer by ID
 */
export const useCustomer = (id: number) => {
  return useQuery({
    queryKey: ['customer', id],
    queryFn: () => customerService.getById(id),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  });
};

/**
 * Get customer statistics
 */
export const useCustomerStats = (id: number, filters?: DateRangeFilter) => {
  return useQuery({
    queryKey: ['customer', id, 'stats', filters],
    queryFn: () => customerService.getStats(id, filters),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  });
};

/**
 * Get customer links
 */
export const useCustomerLinks = (
  id: number,
  params?: PaginationParams & DateRangeFilter
) => {
  return useQuery({
    queryKey: ['customer', id, 'links', params],
    queryFn: () => customerService.getLinks(id, params),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  });
};

/**
 * Get customer analysis
 */
export const useCustomerAnalysis = (id: number, filters?: DateRangeFilter) => {
  return useQuery({
    queryKey: ['customer', id, 'analysis', filters],
    queryFn: () => customerService.getAnalysis(id, filters),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  });
};
```

**Tasks:**
- [ ] Skapa src/hooks/useCustomers.ts
- [ ] Implementera useCustomers hook
- [ ] Implementera useCustomer hook
- [ ] Implementera useCustomerStats hook
- [ ] Implementera useCustomerLinks hook
- [ ] Implementera useCustomerAnalysis hook
- [ ] Konfigurera query keys
- [ ] Sätt staleTime till 5 minuter

---

### 5.2 Links Hooks ✓

**Fil:** `gui/frontend/src/hooks/useLinks.ts`

```typescript
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { linksService } from '@services';
import type { FilterParams, Link } from '@types';

/**
 * Get all links with filters
 */
export const useLinks = (params?: FilterParams) => {
  return useQuery({
    queryKey: ['links', params],
    queryFn: () => linksService.getAll(params),
    staleTime: 5 * 60 * 1000,
    retry: 2,
  });
};

/**
 * Get single link by ID
 */
export const useLink = (id: number) => {
  return useQuery({
    queryKey: ['link', id],
    queryFn: () => linksService.getById(id),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  });
};

/**
 * Get links statistics
 */
export const useLinkStats = (filters?: FilterParams) => {
  return useQuery({
    queryKey: ['links', 'stats', filters],
    queryFn: () => linksService.getStats(filters),
    staleTime: 5 * 60 * 1000,
  });
};

/**
 * Create link mutation (future)
 */
export const useCreateLink = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (link: Partial<Link>) => linksService.create(link),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['links'] });
    },
  });
};

/**
 * Update link mutation (future)
 */
export const useUpdateLink = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, link }: { id: number; link: Partial<Link> }) =>
      linksService.update(id, link),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['link', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['links'] });
    },
  });
};

/**
 * Delete link mutation (future)
 */
export const useDeleteLink = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => linksService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['links'] });
    },
  });
};
```

**Tasks:**
- [ ] Skapa src/hooks/useLinks.ts
- [ ] Implementera useLinks hook
- [ ] Implementera useLink hook
- [ ] Implementera useLinkStats hook
- [ ] Implementera CRUD mutations (för framtiden)
- [ ] Konfigurera query invalidation

---

### 5.3 Dashboard Hooks ✓

**Fil:** `gui/frontend/src/hooks/useDashboard.ts`

```typescript
import { useQuery } from '@tanstack/react-query';
import { dashboardService } from '@services';

/**
 * Get dashboard metrics
 */
export const useDashboardMetrics = () => {
  return useQuery({
    queryKey: ['dashboard', 'metrics'],
    queryFn: () => dashboardService.getMetrics(),
    staleTime: 2 * 60 * 1000, // 2 minutes (more frequent updates)
    refetchInterval: 5 * 60 * 1000, // Auto-refetch every 5 minutes
  });
};

/**
 * Get activity feed
 */
export const useActivity = (limit: number = 10) => {
  return useQuery({
    queryKey: ['dashboard', 'activity', limit],
    queryFn: () => dashboardService.getActivity(limit),
    staleTime: 1 * 60 * 1000, // 1 minute
    refetchInterval: 2 * 60 * 1000, // Auto-refetch every 2 minutes
  });
};

/**
 * Get top publishers
 */
export const useTopPublishers = (limit: number = 10) => {
  return useQuery({
    queryKey: ['dashboard', 'top-publishers', limit],
    queryFn: () => dashboardService.getTopPublishers(limit),
    staleTime: 5 * 60 * 1000,
  });
};
```

**Tasks:**
- [ ] Skapa src/hooks/useDashboard.ts
- [ ] Implementera useDashboardMetrics hook
- [ ] Implementera useActivity hook
- [ ] Implementera useTopPublishers hook
- [ ] Konfigurera auto-refetch för dashboard
- [ ] Sätt kortare staleTime för real-time data

---

### 5.4 Utility Hooks ✓

**Fil:** `gui/frontend/src/hooks/usePagination.ts`

```typescript
import { useState, useCallback } from 'react';

interface UsePaginationProps {
  initialPage?: number;
  initialPageSize?: number;
  totalPages?: number;
}

export const usePagination = ({
  initialPage = 1,
  initialPageSize = 50,
  totalPages = 1,
}: UsePaginationProps = {}) => {
  const [page, setPage] = useState(initialPage);
  const [pageSize, setPageSize] = useState(initialPageSize);

  const nextPage = useCallback(() => {
    setPage((prev) => Math.min(prev + 1, totalPages));
  }, [totalPages]);

  const prevPage = useCallback(() => {
    setPage((prev) => Math.max(prev - 1, 1));
  }, []);

  const goToPage = useCallback((newPage: number) => {
    setPage(Math.max(1, Math.min(newPage, totalPages)));
  }, [totalPages]);

  const changePageSize = useCallback((newSize: number) => {
    setPageSize(newSize);
    setPage(1); // Reset to first page
  }, []);

  return {
    page,
    pageSize,
    setPage,
    setPageSize,
    nextPage,
    prevPage,
    goToPage,
    changePageSize,
  };
};
```

**Fil:** `gui/frontend/src/hooks/useDebounce.ts`

```typescript
import { useState, useEffect } from 'react';

export const useDebounce = <T>(value: T, delay: number = 500): T => {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
};
```

**Tasks:**
- [ ] Skapa src/hooks/usePagination.ts
- [ ] Skapa src/hooks/useDebounce.ts
- [ ] Implementera pagination logic
- [ ] Implementera debounce logic
- [ ] Testa hooks fungerar

---

### 5.5 Keyboard Shortcuts Hook ✓

**Fil:** `gui/frontend/src/hooks/useKeyboardShortcuts.tsx`

```typescript
import { useEffect } from 'react';

interface KeyboardShortcutsHandlers {
  onToggleTheme?: () => void;
  onNavigate?: (route: string) => void;
  onEscape?: () => void;
}

export const useKeyboardShortcuts = ({
  onToggleTheme,
  onNavigate,
  onEscape,
}: KeyboardShortcutsHandlers) => {
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      const isModifierPressed = e.metaKey || e.ctrlKey;

      // Escape key
      if (e.key === 'Escape' && onEscape) {
        onEscape();
        return;
      }

      // Modifier key shortcuts
      if (isModifierPressed) {
        switch (e.key) {
          case '/':
            e.preventDefault();
            onToggleTheme?.();
            break;
          case '1':
            e.preventDefault();
            onNavigate?.('dashboard');
            break;
          case '2':
            e.preventDefault();
            onNavigate?.('customers');
            break;
          case '3':
            e.preventDefault();
            onNavigate?.('customer-analysis');
            break;
          case '4':
            e.preventDefault();
            onNavigate?.('link-explorer');
            break;
          case '5':
            e.preventDefault();
            onNavigate?.('competitive');
            break;
          case '6':
            e.preventDefault();
            onNavigate?.('ai-chat');
            break;
          case '7':
            e.preventDefault();
            onNavigate?.('settings');
            break;
        }
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [onToggleTheme, onNavigate, onEscape]);
};
```

**Tasks:**
- [ ] Skapa src/hooks/useKeyboardShortcuts.tsx
- [ ] Implementera keyboard handlers
- [ ] Lägg till alla shortcuts från befintlig app
- [ ] Testa shortcuts fungerar

---

### 5.6 Hooks Index ✓

**Fil:** `gui/frontend/src/hooks/index.ts`

```typescript
/**
 * Central export point for all hooks
 */

export * from './useCustomers';
export * from './useLinks';
export * from './useDashboard';
export * from './usePagination';
export * from './useDebounce';
export * from './useKeyboardShortcuts';
```

**Tasks:**
- [ ] Skapa src/hooks/index.ts
- [ ] Exportera alla hooks
- [ ] Verifiera imports

---

## ✅ PHASE 5 CHECKLIST

- [ ] useCustomers.ts skapad med alla customer queries
- [ ] useLinks.ts skapad med link queries och mutations
- [ ] useDashboard.ts skapad med dashboard queries
- [ ] usePagination.ts skapad
- [ ] useDebounce.ts skapad
- [ ] useKeyboardShortcuts.tsx skapad
- [ ] index.ts skapad med exports
- [ ] React Query konfigurerat korrekt
- [ ] Query invalidation fungerar
- [ ] Hooks testade

**Status:** ⏳ Ej påbörjad | 🔄 Pågående | ✅ Klar

---

## 🛠️ PHASE 6: UTILS & HELPERS

**Mål:** Skapa utility functions och helpers

### 6.1 Formatters ✓

**Fil:** `gui/frontend/src/utils/formatters.ts`

```typescript
import { format, parseISO, formatDistanceToNow } from 'date-fns';

/**
 * Format date to YYYY-MM format (backend format)
 */
export const formatDateToYYYYMM = (date: Date): string => {
  return format(date, 'yyyy-MM');
};

/**
 * Format date to readable string
 */
export const formatDate = (dateString: string, formatStr: string = 'MMM dd, yyyy'): string => {
  try {
    return format(parseISO(dateString), formatStr);
  } catch {
    return dateString;
  }
};

/**
 * Format relative time (e.g., "2 hours ago")
 */
export const formatRelativeTime = (dateString: string): string => {
  try {
    return formatDistanceToNow(parseISO(dateString), { addSuffix: true });
  } catch {
    return dateString;
  }
};

/**
 * Format number with thousand separators
 */
export const formatNumber = (num: number): string => {
  return new Intl.NumberFormat('en-US').format(num);
};

/**
 * Format percentage
 */
export const formatPercentage = (value: number, decimals: number = 1): string => {
  return `${value.toFixed(decimals)}%`;
};

/**
 * Format currency (optional - for future)
 */
export const formatCurrency = (amount: number, currency: string = 'USD'): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(amount);
};

/**
 * Truncate text with ellipsis
 */
export const truncateText = (text: string, maxLength: number): string => {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength - 3) + '...';
};
```

**Tasks:**
- [ ] Skapa src/utils/formatters.ts
- [ ] Implementera date formatters med date-fns
- [ ] Implementera number formatters
- [ ] Implementera text formatters
- [ ] Exportera alla functions
- [ ] Testa formatters

---

### 6.2 Validators ✓

**Fil:** `gui/frontend/src/utils/validators.ts`

```typescript
/**
 * Validate URL format
 */
export const isValidUrl = (url: string): boolean => {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
};

/**
 * Validate domain format
 */
export const isValidDomain = (domain: string): boolean => {
  const domainRegex = /^[a-zA-Z0-9][a-zA-Z0-9-]{0,61}[a-zA-Z0-9]?\.[a-zA-Z]{2,}$/;
  return domainRegex.test(domain);
};

/**
 * Validate email format
 */
export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

/**
 * Validate date range
 */
export const isValidDateRange = (fromDate?: string, toDate?: string): boolean => {
  if (!fromDate || !toDate) return true;
  
  try {
    const from = new Date(fromDate);
    const to = new Date(toDate);
    return from <= to;
  } catch {
    return false;
  }
};

/**
 * Validate YYYY-MM format
 */
export const isValidYYYYMM = (dateString: string): boolean => {
  const yyyymmRegex = /^\d{4}-\d{2}$/;
  if (!yyyymmRegex.test(dateString)) return false;
  
  const [year, month] = dateString.split('-').map(Number);
  return month >= 1 && month <= 12 && year >= 2000;
};

/**
 * Validate pagination params
 */
export const isValidPagination = (page: number, pageSize: number): boolean => {
  return page > 0 && pageSize > 0 && pageSize <= 100;
};
```

**Tasks:**
- [ ] Skapa src/utils/validators.ts
- [ ] Implementera URL validator
- [ ] Implementera domain validator
- [ ] Implementera date validators
- [ ] Implementera pagination validator
- [ ] Testa validators

---

### 6.3 Helpers ✓

**Fil:** `gui/frontend/src/utils/helpers.ts`

```typescript
import type { Customer, Link } from '@types';

/**
 * Calculate health score based on various metrics
 */
export const calculateHealthScore = (customer: Customer): number => {
  // Placeholder logic - implement based on business rules
  const { total_links } = customer;
  
  if (total_links >= 300) return 90;
  if (total_links >= 200) return 75;
  if (total_links >= 100) return 60;
  if (total_links >= 50) return 45;
  return 30;
};

/**
 * Get status based on health score
 */
export const getStatusFromHealth = (health: number): 'active' | 'warning' | 'danger' => {
  if (health >= 70) return 'active';
  if (health >= 40) return 'warning';
  return 'danger';
};

/**
 * Group links by date (month)
 */
export const groupLinksByMonth = (links: Link[]): Record<string, Link[]> => {
  return links.reduce((acc, link) => {
    const month = link.published_at.substring(0, 7); // YYYY-MM
    if (!acc[month]) acc[month] = [];
    acc[month].push(link);
    return acc;
  }, {} as Record<string, Link[]>);
};

/**
 * Calculate growth percentage
 */
export const calculateGrowthPercentage = (current: number, previous: number): number => {
  if (previous === 0) return current > 0 ? 100 : 0;
  return ((current - previous) / previous) * 100;
};

/**
 * Sort array by key
 */
export const sortBy = <T>(
  array: T[],
  key: keyof T,
  order: 'asc' | 'desc' = 'asc'
): T[] => {
  return [...array].sort((a, b) => {
    const aVal = a[key];
    const bVal = b[key];
    
    if (aVal < bVal) return order === 'asc' ? -1 : 1;
    if (aVal > bVal) return order === 'asc' ? 1 : -1;
    return 0;
  });
};

/**
 * Debounce function (for non-hook usage)
 */
export const debounce = <T extends (...args: any[]) => any>(
  func: T,
  delay: number
): ((...args: Parameters<T>) => void) => {
  let timeoutId: ReturnType<typeof setTimeout>;
  
  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func(...args), delay);
  };
};

/**
 * Generate unique ID
 */
export const generateId = (): string => {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

/**
 * Download data as JSON file
 */
export const downloadJSON = (data: any, filename: string): void => {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filename}.json`;
  a.click();
  URL.revokeObjectURL(url);
};

/**
 * Download data as CSV file
 */
export const downloadCSV = (data: any[], filename: string): void => {
  if (data.length === 0) return;
  
  const headers = Object.keys(data[0]);
  const csv = [
    headers.join(','),
    ...data.map((row) =>
      headers.map((header) => JSON.stringify(row[header] ?? '')).join(',')
    ),
  ].join('\n');
  
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filename}.csv`;
  a.click();
  URL.revokeObjectURL(url);
};
```

**Tasks:**
- [ ] Skapa src/utils/helpers.ts
- [ ] Implementera health score calculator
- [ ] Implementera data grouping functions
- [ ] Implementera growth calculator
- [ ] Implementera download functions
- [ ] Testa alla helpers

---

### 6.4 Utils Index ✓

**Fil:** `gui/frontend/src/utils/index.ts`

```typescript
/**
 * Central export point for all utilities
 */

export * from './formatters';
export * from './validators';
export * from './helpers';
```

**Tasks:**
- [ ] Skapa src/utils/index.ts
- [ ] Exportera alla utilities
- [ ] Verifiera imports

---

## ✅ PHASE 6 CHECKLIST

- [ ] formatters.ts skapad med date/number formatters
- [ ] validators.ts skapad med validation functions
- [ ] helpers.ts skapad med utility functions
- [ ] index.ts skapad med exports
- [ ] Alla functions testade
- [ ] date-fns korrekt använt
- [ ] Export functions fungerar

**Status:** ⏳ Ej påbörjad | 🔄 Pågående | ✅ Klar

---

## 🧩 PHASE 7: COMPONENTS MIGRATION

**Mål:** Migrera alla komponenter till ny struktur

**Approach:** Kopiera från befintlig kod, uppdatera imports, integrera med nya services/stores

### 7.1 Common Components ✓

**Components att migrera:**
- [ ] Button.tsx
- [ ] Card.tsx
- [ ] Badge.tsx
- [ ] Table.tsx
- [ ] Input.tsx
- [ ] LoadingSpinner.tsx
- [ ] EmptyState.tsx
- [ ] KPICard.tsx
- [ ] Toast.tsx

**Ändringar:**
- Uppdatera imports till `@types`, `@utils`, etc.
- Använd Zustand stores istället för Context
- Behåll all styling och functionality

**Tasks:**
- [ ] Skapa src/components/common/
- [ ] Migrera alla common components
- [ ] Uppdatera imports till nya path aliases
- [ ] Verifiera styling fungerar
- [ ] Testa alla components isolerat

---

### 7.2 Layout Components ✓

**Components att migrera:**
- [ ] Header.tsx
- [ ] Sidebar.tsx
- [ ] MainLayout.tsx

**Ändringar:**
- Integrera med useUIStore för sidebar state
- Integrera med useProjectStore för project selection
- Uppdatera imports

**Tasks:**
- [ ] Skapa src/components/layout/
- [ ] Migrera Header (använd useUIStore, useProjectStore)
- [ ] Migrera Sidebar (använd useUIStore för collapse)
- [ ] Migrera MainLayout
- [ ] Testa layout fungerar
- [ ] Verifiera responsive design

---

### 7.3 Chart Components ✓

**Components att migrera:**
- [ ] AnchorPieChart.tsx
- [ ] LinkVelocityChart.tsx
- [ ] GrowthChart (ny baserat på Recharts)

**Ändringar:**
- Uppdatera imports
- Använd types från @types
- Behåll Recharts implementation

**Tasks:**
- [ ] Skapa src/components/charts/
- [ ] Migrera AnchorPieChart
- [ ] Migrera LinkVelocityChart
- [ ] Skapa GrowthChart enligt spec
- [ ] Testa alla charts med mock data
- [ ] Verifiera responsive

---

### 7.4 Dashboard Components ✓

**Components att migrera:**
- [ ] MetricCard (från KPICard)
- [ ] ActivityFeed (ny)
- [ ] TopPublishers (ny)
- [ ] QuickStats (ny)

**Tasks:**
- [ ] Skapa src/components/dashboard/
- [ ] Migrera/skapa MetricCard
- [ ] Skapa ActivityFeed
- [ ] Skapa TopPublishers
- [ ] Integrera med useDashboard hooks
- [ ] Testa med real data från backend

---

### 7.5 Customer Components ✓

**Components att migrera:**
- [ ] CustomerCard
- [ ] CustomerList
- [ ] StatsCards
- [ ] LinksTable
- [ ] TopPublishersTable
- [ ] TopAnchorsTable

**Tasks:**
- [ ] Skapa src/components/customer/
- [ ] Migrera alla customer components
- [ ] Integrera med useCustomers hooks
- [ ] Uppdatera imports
- [ ] Testa med real API data

---

### 7.6 Analysis Components ✓

**Components att migrera från Customer Analysis:**
- [ ] AnchorAnalysisToolbar
- [ ] FrequencyView
- [ ] WordCloudView
- [ ] SearchView
- [ ] ComparisonView
- [ ] DomainSourcesView
- [ ] LinkVelocityView
- [ ] TargetURLsView
- [ ] ManageLinksView
- [ ] StatisticsPanel

**Tasks:**
- [ ] Skapa src/components/analysis/
- [ ] Migrera alla analysis components
- [ ] Integrera med nya hooks
- [ ] Uppdatera imports
- [ ] Testa alla views

---

### 7.7 Filter Components ✓

**Components att migrera:**
- [ ] DateRangeFilter
- [ ] DatePicker
- [ ] SearchInput (ny baserad på befintlig functionality)

**Tasks:**
- [ ] Skapa src/components/filters/
- [ ] Migrera DateRangeFilter
- [ ] Migrera DatePicker
- [ ] Skapa SearchInput med useDebounce
- [ ] Integrera med useFilterStore
- [ ] Testa filter updates

---

### 7.8 Navigation Components ✓

**Components att migrera:**
- [ ] Breadcrumbs
- [ ] TabNavigation
- [ ] PageTransition

**Tasks:**
- [ ] Skapa src/components/navigation/
- [ ] Migrera Breadcrumbs
- [ ] Migrera TabNavigation
- [ ] Migrera PageTransition
- [ ] Integrera med React Router
- [ ] Testa navigation fungerar

---

### 7.9 Modal/Dialog Components ✓

**Components att skapa/migrera:**
- [ ] Modal (base component)
- [ ] LinkFormModal
- [ ] DeleteConfirmModal
- [ ] ConfirmDialog (ny)

**Tasks:**
- [ ] Skapa src/components/modals/
- [ ] Migrera/skapa alla modal components
- [ ] Integrera med useUIStore för modal state
- [ ] Testa open/close fungerar
- [ ] Verifiera escape key handling

---

## ✅ PHASE 7 CHECKLIST

- [ ] Alla common components migrerade
- [ ] Alla layout components migrerade
- [ ] Alla chart components migrerade
- [ ] Alla dashboard components migrerade
- [ ] Alla customer components migrerade
- [ ] Alla analysis components migrerade
- [ ] Alla filter components migrerade
- [ ] Alla navigation components migrerade
- [ ] Alla modal components migrerade
- [ ] Path aliases fungerar (@components/*)
- [ ] Imports uppdaterade till @types, @utils, @store
- [ ] Zustand stores integrerade
- [ ] Styling bevarad
- [ ] Responsive design fungerar
- [ ] Dark mode fungerar
- [ ] Alla components testade isolerat

**Status:** ⏳ Ej påbörjad | 🔄 Pågående | ✅ Klar

---

## 📄 PHASE 8: PAGES MIGRATION

**Mål:** Migrera alla page components och integrera med ny struktur

### 8.1 Dashboard Page ✓

**Fil:** `gui/frontend/src/pages/Dashboard.tsx`

**Migration Steps:**
1. Kopiera befintlig Dashboard.tsx
2. Uppdatera imports till:
   - `@components/dashboard/*`
   - `@components/charts/*`
   - `@hooks/useDashboard`
   - `@store`
3. Ersätt mock data med useDashboardMetrics hook
4. Integrera useActivity för activity feed
5. Integrera useProjectStore för selected project
6. Testa med real backend data

**Tasks:**
- [ ] Skapa src/pages/Dashboard.tsx
- [ ] Migrera component structure
- [ ] Uppdatera alla imports
- [ ] Integrera useDashboardMetrics hook
- [ ] Integrera useActivity hook
- [ ] Integrera useTopPublishers hook
- [ ] Integrera useProjectStore
- [ ] Filtrera data baserat på selected project
- [ ] Testa med real API
- [ ] Verifiera metrics uppdateras
- [ ] Testa loading states
- [ ] Testa error states

---

### 8.2 Customers Page ✓

**Fil:** `gui/frontend/src/pages/Customers.tsx`

**Migration Steps:**
1. Kopiera befintlig CustomerList.tsx
2. Byt namn till Customers.tsx
3. Uppdatera imports
4. Ersätt mock data med useCustomers hook
5. Integrera useFilterStore för filters
6. Integrera usePagination för pagination
7. Integrera search med useDebounce

**Tasks:**
- [ ] Skapa src/pages/Customers.tsx
- [ ] Migrera customer list structure
- [ ] Uppdatera imports
- [ ] Integrera useCustomers hook
- [ ] Integrera useFilterStore för search/filters
- [ ] Integrera usePagination hook
- [ ] Implementera useDebounce för search
- [ ] Testa search fungerar
- [ ] Testa pagination fungerar
- [ ] Testa filtering fungerar
- [ ] Testa sorting fungerar
- [ ] Verifiera customer click navigation

---

### 8.3 Customer Detail Page ✓

**Fil:** `gui/frontend/src/pages/CustomerDetail.tsx`

**Migration Steps:**
1. Kopiera befintlig CustomerAnalysis.tsx
2. Byt namn till CustomerDetail.tsx
3. Uppdatera imports
4. Ersätt mock data med hooks:
   - useCustomer för customer info
   - useCustomerStats för stats
   - useCustomerAnalysis för analysis data
   - useCustomerLinks för links table
5. Integrera useFilterStore för date range
6. Integrera alla analysis components

**Tasks:**
- [ ] Skapa src/pages/CustomerDetail.tsx
- [ ] Migrera analysis page structure
- [ ] Uppdatera imports
- [ ] Integrera useCustomer hook
- [ ] Integrera useCustomerStats hook
- [ ] Integrera useCustomerAnalysis hook
- [ ] Integrera useCustomerLinks hook
- [ ] Integrera DateRangeFilter med useFilterStore
- [ ] Migrera alla 10 tabs
- [ ] Testa tab switching
- [ ] Testa date filtering
- [ ] Testa alla charts fungerar
- [ ] Verifiera all data från backend

---

### 8.4 Links Page ✓

**Fil:** `gui/frontend/src/pages/Links.tsx`

**Migration Steps:**
1. Kopiera befintlig LinkExplorer.tsx
2. Byt namn till Links.tsx
3. Uppdatera imports
4. Ersätt mock data med useLinks hook
5. Integrera advanced filtering
6. Integrera export functionality

**Tasks:**
- [ ] Skapa src/pages/Links.tsx
- [ ] Migrera link explorer structure
- [ ] Uppdatera imports
- [ ] Integrera useLinks hook
- [ ] Integrera useFilterStore
- [ ] Integrera advanced filters
- [ ] Integrera search med debounce
- [ ] Integrera pagination
- [ ] Integrera export (CSV/JSON)
- [ ] Testa filtering fungerar
- [ ] Testa search fungerar
- [ ] Testa export fungerar

---

### 8.5 Analysis Page ✓

**Fil:** `gui/frontend/src/pages/Analysis.tsx`

**Migration Steps:**
1. Skapa ny Analysis page för cross-customer analysis
2. Implementera competitor comparison
3. Implementera industry trends
4. Integrera analysis services

**Tasks:**
- [ ] Skapa src/pages/Analysis.tsx
- [ ] Implementera page structure
- [ ] Integrera useAnalysis hooks (future)
- [ ] Implementera customer comparison
- [ ] Implementera trend analysis
- [ ] Lägg till charts för comparison
- [ ] Testa med backend (när endpoints finns)

**Note:** Denna page kan vara enklare initially om backend endpoints inte finns än.

---

### 8.6 Competitive Benchmarking Page ✓

**Fil:** `gui/frontend/src/pages/CompetitiveBenchmarking.tsx`

**Migration Steps:**
1. Kopiera befintlig CompetitiveBenchmarking.tsx
2. Uppdatera imports
3. Behåll all functionality (redan komplett)
4. Integrera med services när API finns

**Tasks:**
- [ ] Skapa src/pages/CompetitiveBenchmarking.tsx
- [ ] Kopiera befintlig implementation
- [ ] Uppdatera imports
- [ ] Integrera med backend (future)
- [ ] Verifiera all functionality fungerar

---

### 8.7 AI Chat Page ✓

**Fil:** `gui/frontend/src/pages/AIChat.tsx`

**Migration Steps:**
1. Kopiera befintlig AIChat.tsx
2. Uppdatera imports
3. Behåll chat functionality
4. Integrera med AI service (future)

**Tasks:**
- [ ] Skapa src/pages/AIChat.tsx
- [ ] Migrera chat interface
- [ ] Uppdatera imports
- [ ] Behåll mock responses (tills AI API finns)
- [ ] Verifiera chat fungerar

---

### 8.8 Settings Page ✓

**Fil:** `gui/frontend/src/pages/Settings.tsx`

**Migration Steps:**
1. Kopiera befintlig Settings.tsx
2. Uppdatera imports
3. Integrera med useUIStore för preferences
4. Implementera settings save (future)

**Tasks:**
- [ ] Skapa src/pages/Settings.tsx
- [ ] Migrera settings structure
- [ ] Uppdatera imports
- [ ] Integrera useUIStore
- [ ] Implementera theme toggle
- [ ] Implementera preferences save
- [ ] Testa settings fungerar

---

### 8.9 404 / Error Pages ✓

**Fil:** `gui/frontend/src/pages/NotFound.tsx`  
**Fil:** `gui/frontend/src/pages/ErrorPage.tsx`

**Tasks:**
- [ ] Skapa NotFound.tsx för 404
- [ ] Skapa ErrorPage.tsx för errors
- [ ] Implementera user-friendly messages
- [ ] Lägg till navigation hem

---

## ✅ PHASE 8 CHECKLIST

- [ ] Dashboard.tsx migrerad med real data hooks
- [ ] Customers.tsx migrerad med filtering/pagination
- [ ] CustomerDetail.tsx migrerad med all analysis
- [ ] Links.tsx migrerad med advanced features
- [ ] Analysis.tsx skapad (basic implementation)
- [ ] CompetitiveBenchmarking.tsx migrerad
- [ ] AIChat.tsx migrerad
- [ ] Settings.tsx migrerad
- [ ] NotFound.tsx skapad
- [ ] ErrorPage.tsx skapad
- [ ] Alla pages använder nya hooks
- [ ] Alla pages använder nya stores
- [ ] Mock data ersatt med API calls
- [ ] Loading states implementerade
- [ ] Error handling implementerat
- [ ] Path aliases fungerar (@pages/*)
- [ ] Alla pages testade med backend

**Status:** ⏳ Ej påbörjad | 🔄 Pågående | ✅ Klar

---

## 🛣️ PHASE 9: ROUTING & APP SETUP

**Mål:** Sätt upp React Router och main App component

### 9.1 App Component ✓

**Fil:** `gui/frontend/src/App.tsx`

```typescript
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';

// Layout
import { Layout } from '@components/layout/Layout';

// Pages
import { Dashboard } from '@pages/Dashboard';
import { Customers } from '@pages/Customers';
import { CustomerDetail } from '@pages/CustomerDetail';
import { Links } from '@pages/Links';
import { Analysis } from '@pages/Analysis';
import { CompetitiveBenchmarking } from '@pages/CompetitiveBenchmarking';
import { AIChat } from '@pages/AIChat';
import { Settings } from '@pages/Settings';
import { NotFound } from '@pages/NotFound';

// Error Boundary
import { ErrorBoundary } from '@components/errors/ErrorBoundary';

// Create Query Client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 5 * 60 * 1000, // 5 minutes
    },
    mutations: {
      retry: 0,
    },
  },
});

function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Layout />}>
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="customers" element={<Customers />} />
              <Route path="customers/:id" element={<CustomerDetail />} />
              <Route path="links" element={<Links />} />
              <Route path="analysis" element={<Analysis />} />
              <Route path="competitive" element={<CompetitiveBenchmarking />} />
              <Route path="ai-chat" element={<AIChat />} />
              <Route path="settings" element={<Settings />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </BrowserRouter>
        <ReactQueryDevtools initialIsOpen={false} />
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;
```

**Tasks:**
- [ ] Skapa src/App.tsx
- [ ] Konfigurera React Router v6
- [ ] Konfigurera React Query Client
- [ ] Lägg till ErrorBoundary
- [ ] Konfigurera Layout wrapper
- [ ] Lägg till alla routes
- [ ] Konfigurera redirect från / till /dashboard
- [ ] Lägg till 404 route
- [ ] Testa navigation fungerar
- [ ] Verifiera React Query DevTools

---

### 9.2 Main Entry Point ✓

**Fil:** `gui/frontend/src/main.tsx`

```typescript
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// Initialize dark mode from localStorage
const savedTheme = localStorage.getItem('linkdb-ui');
if (savedTheme) {
  try {
    const uiState = JSON.parse(savedTheme);
    if (uiState.state?.isDarkMode) {
      document.documentElement.classList.add('dark');
    }
  } catch (e) {
    console.error('Failed to parse theme from localStorage', e);
  }
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

**Tasks:**
- [ ] Skapa src/main.tsx
- [ ] Implementera React root
- [ ] Lägg till dark mode initialization
- [ ] Importera index.css
- [ ] Verifiera app renderas

---

### 9.3 Layout Component Update ✓

**Fil:** `gui/frontend/src/components/layout/Layout.tsx`

```typescript
import { useEffect } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { useUIStore } from '@store';
import { useProjectStore } from '@store';
import { useKeyboardShortcuts } from '@hooks';

export const Layout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { isDarkMode, isSidebarCollapsed, toggleTheme } = useUIStore();
  const { selectedProject } = useProjectStore();

  // Keyboard shortcuts
  useKeyboardShortcuts({
    onToggleTheme: toggleTheme,
    onNavigate: (route) => navigate(`/${route}`),
  });

  // Scroll to top on route change
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      
      <div
        className={`
          min-h-screen bg-gray-100 dark:bg-gray-900
          w-full transition-all duration-300 ease-in-out
          ${isSidebarCollapsed ? 'lg:ml-0' : 'lg:ml-64'}
          overflow-x-hidden
        `}
      >
        <Header />
        
        <main className="p-4 sm:p-6 lg:p-8">
          <div className="max-w-full">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};
```

**Tasks:**
- [ ] Uppdatera Layout med React Router Outlet
- [ ] Integrera useUIStore
- [ ] Integrera useProjectStore
- [ ] Integrera useKeyboardShortcuts
- [ ] Lägg till scroll-to-top on route change
- [ ] Testa layout fungerar
- [ ] Verifiera sidebar toggle
- [ ] Verifiera keyboard shortcuts

---

### 9.4 HTML Template ✓

**Fil:** `gui/frontend/index.html`

```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/vite.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="description" content="LinkDB Analytics - Professional SEO Link Analysis Dashboard" />
    <title>LinkDB Analytics</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

**Tasks:**
- [ ] Skapa index.html
- [ ] Lägg till meta tags
- [ ] Lägg till title
- [ ] Lägg till favicon (optional)
- [ ] Verifiera script import

---

## ✅ PHASE 9 CHECKLIST

- [ ] App.tsx skapad med routes
- [ ] main.tsx skapad med root
- [ ] Layout.tsx uppdaterad med Outlet
- [ ] index.html skapad
- [ ] React Router konfigurerat
- [ ] React Query konfigurerat
- [ ] ErrorBoundary integrerat
- [ ] Keyboard shortcuts fungerar
- [ ] Navigation mellan pages fungerar
- [ ] URL routing fungerar
- [ ] Browser back/forward fungerar
- [ ] Dark mode persists across routes
- [ ] Selected project persists

**Status:** ⏳ Ej påbörjad | 🔄 Pågående | ✅ Klar

---

## ✅ PHASE 10: TESTING & VERIFICATION

**Mål:** Verifiera all funktionalitet och backend integration

### 10.1 Backend Connection Test ✓

**Tasks:**
- [ ] Starta backend: `cd gui/backend && python app_optimized.py`
- [ ] Starta frontend: `cd gui/frontend && npm run dev`
- [ ] Verifiera proxy fungerar (requests går till :8000)
- [ ] Testa GET /api/v1/customers
- [ ] Testa GET /api/v1/dashboard/metrics
- [ ] Verifiera CORS är konfigurerat i backend
- [ ] Kontrollera Network tab i DevTools
- [ ] Verifiera inga CORS errors

---

### 10.2 Pages Functionality Test ✓

**Dashboard:**
- [ ] Metrics cards visar real data
- [ ] Charts renderas korrekt
- [ ] Activity feed visar recent activity
- [ ] Top publishers visar data
- [ ] Project selector fungerar
- [ ] Loading states visas
- [ ] Error states hanteras

**Customers:**
- [ ] Customer list visar real data
- [ ] Search fungerar med debounce
- [ ] Pagination fungerar
- [ ] Sorting fungerar
- [ ] Click på customer navigerar till detail
- [ ] Filters fungerar

**Customer Detail:**
- [ ] Customer data laddas från API
- [ ] Stats cards visar korrekt data
- [ ] Growth chart visar real data
- [ ] Alla 10 tabs fungerar
- [ ] Date range filter fungerar
- [ ] Links table pagineras korrekt
- [ ] Top publishers/anchors visar data

**Links:**
- [ ] Links table visar real data
- [ ] Advanced filters fungerar
- [ ] Search fungerar
- [ ] Pagination fungerar
- [ ] Export fungerar (CSV/JSON)

**Other Pages:**
- [ ] Competitive Benchmarking renderas
- [ ] AI Chat fungerar
- [ ] Settings sparar preferences

---

### 10.3 State Management Test ✓

**useFilterStore:**
- [ ] Date range updates fungerar
- [ ] Search term updates fungerar
- [ ] Filters persists i localStorage
- [ ] Reset filters fungerar

**useUIStore:**
- [ ] Dark mode toggle fungerar
- [ ] Theme persists i localStorage
- [ ] Sidebar collapse fungerar
- [ ] Mobile menu fungerar
- [ ] Modal state fungerar

**useProjectStore:**
- [ ] Project selection fungerar
- [ ] Selected project persists
- [ ] Data filters på selected project

---

### 10.4 React Query Test ✓

**Caching:**
- [ ] Data cachas i 5 minuter
- [ ] Stale data refetch fungerar
- [ ] Query invalidation fungerar efter mutations

**Loading States:**
- [ ] isLoading shows spinner
- [ ] isFetching shows indicator
- [ ] Error states shows error message

**Pagination:**
- [ ] Queries uppdateras vid page change
- [ ] Cache fungerar för different pages
- [ ] No duplicate requests

---

### 10.5 Performance Test ✓

**Bundle Size:**
- [ ] npm run build körs utan errors
- [ ] Total bundle size < 500KB (gzipped)
- [ ] Code splitting fungerar
- [ ] Lazy loading fungerar

**Load Time:**
- [ ] Initial page load < 2s
- [ ] Subsequent navigation instant
- [ ] Charts renderas snabbt
- [ ] No layout shifts

**Memory:**
- [ ] No memory leaks
- [ ] Component cleanup fungerar
- [ ] Query cache inte för stor

---

### 10.6 Accessibility Test ✓

**Keyboard Navigation:**
- [ ] Tab order är logisk
- [ ] Keyboard shortcuts fungerar
- [ ] Escape closes modals
- [ ] Enter aktiverar buttons

**Screen Reader:**
- [ ] Semantic HTML används
- [ ] ARIA labels finns där behövs
- [ ] Alt text på images
- [ ] Focus indicators syns

**Color Contrast:**
- [ ] Text har 4.5:1 contrast ratio
- [ ] Dark mode har god kontrast
- [ ] Links är distinguishable

---

### 10.7 Responsive Test ✓

**Mobile (375px):**
- [ ] Layout kollapsar korrekt
- [ ] Sidebar blir mobile menu
- [ ] Tables scrollar horizontellt
- [ ] Charts är responsive
- [ ] Touch targets minst 44x44px

**Tablet (768px):**
- [ ] 2-column grids fungerar
- [ ] Sidebar kan collapse
- [ ] Charts skalas korrekt

**Desktop (1440px+):**
- [ ] Full layout visas
- [ ] Sidebar expanded
- [ ] 3-6 column grids fungerar
- [ ] Charts full width

---

### 10.8 Browser Compatibility Test ✓

**Test i:**
- [ ] Chrome (latest)
- [ ] Firefox (latest)
- [ ] Safari (latest)
- [ ] Edge (latest)

**Verifiera:**
- [ ] All functionality fungerar
- [ ] Styling ser korrekt ut
- [ ] No console errors
- [ ] Performance acceptabel

---

### 10.9 Error Handling Test ✓

**Network Errors:**
- [ ] Backend down - error message visas
- [ ] Timeout - retry fungerar
- [ ] 404 - shows not found
- [ ] 500 - shows server error

**Form Validation:**
- [ ] Required fields valideras
- [ ] Date format valideras
- [ ] URL format valideras
- [ ] Error messages tydliga

**Error Boundary:**
- [ ] Catches runtime errors
- [ ] Shows user-friendly message
- [ ] Provides recovery option

---

### 10.10 Integration Checklist ✓

**Backend Compatibility:**
- [ ] All API endpoints matchar backend routes
- [ ] TypeScript types matchar backend models
- [ ] Pagination format korrekt
- [ ] Date format (YYYY-MM) korrekt
- [ ] Error responses hanteras

**Data Flow:**
- [ ] API calls → React Query → Components
- [ ] Filters → API params → Results
- [ ] Mutations → Invalidation → Refetch
- [ ] Persistence → LocalStorage → Restore

**Security:**
- [ ] No sensitive data in localStorage
- [ ] No API keys in frontend code
- [ ] HTTPS in production (future)
- [ ] Auth tokens handled securely (future)

---

## ✅ PHASE 10 CHECKLIST

- [ ] Backend connection verified
- [ ] All pages tested and working
- [ ] State management tested
- [ ] React Query tested
- [ ] Performance acceptable
- [ ] Accessibility standards met
- [ ] Responsive on all sizes
- [ ] Browser compatibility verified
- [ ] Error handling robust
- [ ] Integration complete
- [ ] No console errors
- [ ] No TypeScript errors
- [ ] Build succeeds
- [ ] Ready for deployment

**Status:** ⏳ Ej påbörjad | 🔄 Pågående | ✅ Klar

---

## 🎉 MIGRATION COMPLETE!

**När alla 10 faser är klara:**

✅ Ny folder-struktur enligt `gui/frontend/` spec  
✅ Alla TypeScript types enligt backend API  
✅ Full API service layer med axios  
✅ Zustand state management istället för Context  
✅ React Query för server state  
✅ Alla components migrerade  
✅ Alla pages migrerade  
✅ React Router konfigurerat  
✅ Backend integration komplett  
✅ Production-ready app

---

## 📊 PROGRESS TRACKER

| Phase | Status | Progress |
|-------|--------|----------|
| 1. Project Setup | ⏳ | 0/7 |
| 2. TypeScript Types | ⏳ | 0/6 |
| 3. API Services | ⏳ | 0/6 |
| 4. State Management | ⏳ | 0/4 |
| 5. Custom Hooks | ⏳ | 0/6 |
| 6. Utils & Helpers | ⏳ | 0/4 |
| 7. Components | ⏳ | 0/9 |
| 8. Pages | ⏳ | 0/9 |
| 9. Routing & App | ⏳ | 0/4 |
| 10. Testing | ⏳ | 0/10 |

**Legend:**
- ⏳ Ej påbörjad
- 🔄 Pågående
- ✅ Klar

---

## 📝 NOTES

### Viktiga Punkter:
1. **Inkrementell approach** - Varje fas kan göras separat
2. **Testning mellan faser** - Verifiera innan nästa fas
3. **Backward compatibility** - Behåll befintlig app tills ny är klar
4. **Mock data först** - Använd mock data om backend inte finns
5. **TypeScript strict mode** - Följ strict types genomgående

### Beroenden mellan faser:
- Phase 2 (Types) måste vara klar innan Phase 3 (Services)
- Phase 3 (Services) måste vara klar innan Phase 5 (Hooks)
- Phase 4 (Zustand) och Phase 5 (Hooks) måste vara klara innan Phase 7 (Components)
- Phase 7 (Components) måste vara klar innan Phase 8 (Pages)
- Phase 8 (Pages) måste vara klar innan Phase 9 (Routing)

### Timing Estimation:
- **Phase 1-2:** 2-3 timmar (setup + types)
- **Phase 3:** 2-3 timmar (API services)
- **Phase 4-6:** 2-3 timmar (stores + hooks + utils)
- **Phase 7:** 4-6 timmar (migrera alla components)
- **Phase 8:** 4-6 timmar (migrera alla pages)
- **Phase 9:** 1-2 timmar (routing + app)
- **Phase 10:** 2-4 timmar (testing)

**Total: 17-30 timmar**

---

## 🚀 NEXT STEPS

**För att börja:**
1. Läs igenom hela planen
2. Börja med Phase 1: Project Setup
3. Bocka av varje task när klar
4. Testa grundligt efter varje phase
5. Gå vidare till nästa phase

**Frågor att ställa:**
- Ska vi behålla befintlig app parallellt?
- Vilken backend URL ska användas?
- Finns backend API redan?
- Ska vi implementera authentication nu?
- Vilka pages är prioriterade först?

**Redo att börja med Phase 1?** 🎯
