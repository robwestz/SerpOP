# ✅ HTML Wireframes - COMPLETE!

## 🎯 Vad är detta?

HTML wireframes = **Skelett/struktur för varje sida UTAN design**.

Ingen styling, inga färger, inga bilder - bara:
- ✅ Exakt placering av element
- ✅ Alla knappar, inputs, tables
- ✅ Kommentarer om funktionalitet
- ✅ API endpoints som behövs

## 📁 Alla Filer (9st)

```
wireframes/
├── index.html                  ← START HÄR (översikt + länkar)
├── README.md                   ← Dokumentation
├── style.css                   ← Minimal CSS (bara layout)
├── _base-layout.html          ← Mall (sidebar + header)
├── dashboard.html             ← Dashboard (KPIs, charts, timeline)
├── customers.html             ← Customer list (filters, table, pagination)
├── customer-detail.html       ← Customer detail (5 tabs)
├── links.html                 ← Links CRUD (ALLA patterns)
├── analysis.html              ← Analytics (charts, insights)
├── reports.html               ← Report generator
└── WIREFRAMES_COMPLETE.md     ← Detta dokument
```

---

## 🚀 Hur du använder dem

### Steg 1: Öppna i Browser
```bash
cd wireframes
open index.html  # Mac
start index.html # Windows

# Eller starta server:
python -m http.server 8000
# → http://localhost:8000/index.html
```

### Steg 2: Utforska varje sida
- Click på varje card i index.html
- Se strukturen och elementen
- Läs API kommentarerna längst ner

### Steg 3: Implementera Backend
- Skapa endpoints baserat på kommentarer
- Använd samma data struktur
- Testa med mock data först

### Steg 4: Koppla Databas
- Ersätt mock data med riktiga queries
- Verifiera att allt fungerar

### Steg 5: Lägg till Design
- Kopiera styling från React components
- Lägg till färger och themes

---

## 📊 Vad varje sida innehåller

### 1. **dashboard.html**
**Innehåll:**
- 4 KPI cards (Total Customers, Links, Active, Growth)
- Link growth chart (line chart)
- Customer distribution (pie chart)
- Recent activity timeline (5 items)
- Top performers table (5 rows)
- Quick actions buttons

**API Endpoints:** 5
- GET /api/dashboard/stats
- GET /api/dashboard/link-growth
- GET /api/dashboard/customer-distribution
- GET /api/dashboard/recent-activity
- GET /api/dashboard/top-performers

---

### 2. **customers.html**
**Innehåll:**
- Search input (debounced)
- Status filter dropdown
- Date range picker
- Active filters display (pills)
- Bulk actions bar (when selected)
- Sortable table (6 columns)
- Pagination
- Add Customer modal (with validation)

**API Endpoints:** 6
- GET /api/customers (list, paginated, filtered)
- POST /api/customers (create)
- PUT /api/customers/:id (update)
- DELETE /api/customers/:id (delete)
- POST /api/customers/bulk-delete
- GET /api/customers/export

**Patterns:**
- ✅ Debounced search
- ✅ Filters
- ✅ Sorting
- ✅ Pagination
- ✅ Bulk selection
- ✅ Modal forms

---

### 3. **customer-detail.html**
**Innehåll:**
- Customer header (brand, domain, status, dates)
- Tab navigation (5 tabs)
- **Overview tab:**
  - 4 KPI cards
  - Recent links (3 items)
  - Date range stats
- **Links tab:** Placeholder for CRUD table
- **Analytics tab:**
  - Link growth chart
  - Publisher distribution (pie)
  - Top anchor texts (progress bars)
  - Domain quality metrics
- **Notes tab:** Empty state
- **Activity tab:** Timeline with icons

**API Endpoints:** 9
- GET /api/customers/:id
- GET /api/customers/:id/stats
- GET /api/customers/:id/links/recent
- GET /api/customers/:id/analytics/growth
- GET /api/customers/:id/analytics/publishers
- GET /api/customers/:id/analytics/anchors
- GET /api/customers/:id/analytics/quality
- GET /api/customers/:id/activity
- GET /api/customers/:id/notes

**Patterns:**
- ✅ Tabs
- ✅ Charts
- ✅ Timeline
- ✅ KPI cards

---

### 4. **links.html** ⭐ REFERENS
**Innehåll:**
- Search input (debounced, 500ms)
- Date range picker (dropdown)
- Active filters display
- Bulk actions bar
- Sortable table (5 columns)
- Pagination
- Add Link modal (full validation)
- Delete confirmation modal
- Toast notifications (placeholders)

**API Endpoints:** 6
- GET /api/links (list, paginated, filtered, sorted)
- POST /api/links (create with validation)
- PUT /api/links/:id (update)
- DELETE /api/links/:id (delete)
- POST /api/links/bulk-delete
- GET/POST /api/links/export

**Form Validation:**
```javascript
publisher_domain:
  - Required
  - Must be valid domain (regex)
  - Error: "Enter a valid domain (e.g., example.com)"

target_url:
  - Required
  - Must be valid URL (new URL())
  - Error: "Enter a valid URL (include http://)"

anchor_text:
  - Required
  - Min length: 3 characters
  - Error: "Anchor text must be at least 3 characters"

published_date:
  - Required
  - Cannot be future date
  - Error: "Date cannot be in the future"
```

**Patterns (ALLA):**
- ✅ Debounced search
- ✅ Date range picker
- ✅ Sortable table
- ✅ Pagination
- ✅ Bulk selection
- ✅ Add modal with validation
- ✅ Delete confirmation
- ✅ Toast notifications
- ✅ Export CSV
- ✅ Loading states
- ✅ Empty states

**Detta är KOMPLETTA referensen för databas-integration!**

---

### 5. **analysis.html**
**Innehåll:**
- Analysis filters (customer, date range, metric type)
- 4 Overview KPI cards
- Temporal patterns chart (multi-line)
- Anchor text distribution (pie)
- Domain quality distribution (bar)
- Publisher type breakdown (table with progress bars)
- AI Insights & Recommendations (3 cards)

**API Endpoints:** 6
- GET /api/analysis/overview
- GET /api/analysis/temporal
- GET /api/analysis/anchors
- GET /api/analysis/domain-quality
- GET /api/analysis/publishers
- GET /api/analysis/insights

---

### 6. **reports.html**
**Innehåll:**
- Report Generator Form:
  - Report type dropdown (5 types)
  - Customer filter
  - Date range (from/to)
  - Format radio buttons (PDF, Excel, CSV)
  - Section checkboxes (7 options)
  - Generate button
- Recent Reports table (3 columns)
- Download/Delete actions

**API Endpoints:** 4
- POST /api/reports/generate
- GET /api/reports (list)
- GET /api/reports/:id/download
- DELETE /api/reports/:id

---

### 7. **_base-layout.html**
**Innehåll:**
- Sidebar (256px wide):
  - Logo
  - Navigation (6 items)
  - User profile (bottom)
- Header:
  - Page title
  - Actions (Search, Notifications, Theme, User)
- Main content area (scrollable)

**API Endpoints:** 3
- GET /api/auth/me (current user)
- GET /api/notifications/unread-count
- Navigation: Static data

---

## 🎨 Style.css - Minimal Layout CSS

```css
/* Endast struktur och placering - INGA färger! */

.app-container          → Flex layout (sidebar + main)
.sidebar                → 256px wide, fixed
.main-content           → Flex-1, scrollable
.header                 → Fixed at top
.page-content           → Scrollable area
.grid-4, .grid-2, .grid-3 → CSS Grid layouts
.card                   → Border + padding
.kpi-card               → Centered text + big number
.filters                → Flex row med gap
.table                  → Full width, borders
.tabs                   → Horizontal tabs
.pagination             → Space between layout
.modal-backdrop         → Fixed overlay
.timeline               → Vertical line + items
.chart-placeholder      → Dashed border placeholder
.bulk-actions           → Space between bar
.empty-state            → Centered content
```

---

## 📡 API Endpoint Summary

### Totalt: 39+ endpoints

**Dashboard:** 5 endpoints
**Customers:** 6 endpoints (list, CRUD, bulk, export)
**Customer Detail:** 9 endpoints (detail + analytics)
**Links:** 6 endpoints (list, CRUD, bulk, export)
**Analysis:** 6 endpoints (charts + insights)
**Reports:** 4 endpoints (generate, list, download, delete)
**Base/Auth:** 3 endpoints (user, notifications, settings)

---

## 🔍 Pattern Reference Quick Guide

| Pattern | Best Example | File |
|---------|--------------|------|
| Debounced Search | Search input (500ms delay) | `links.html` |
| Date Range Picker | Filter by date | `links.html` |
| Sortable Table | Click header to sort | `customers.html` |
| Pagination | Smart page numbers | `customers.html` |
| Bulk Selection | Checkboxes + actions bar | `links.html` |
| Form Validation | Add Link modal | `links.html` |
| Tabs | 5 tabs with content | `customer-detail.html` |
| Charts | Line, Pie, Bar placeholders | `dashboard.html` |
| Timeline | Activity feed | `dashboard.html` |
| Modals | Add/Edit/Confirm | `links.html` |
| KPI Cards | 4 metric cards | `dashboard.html` |
| Empty State | No data message | `links.html` |

---

## 💡 Implementation Tips

### 1. Start med mock data
```javascript
// Testa strukturen först
const mockCustomers = [
  { id: 1, brand: 'Acme Corp', domain: 'acme.com', total_links: 1245 },
  { id: 2, brand: 'Tech Inc', domain: 'tech.io', total_links: 856 },
];
```

### 2. En sida i taget
- Börja med enklaste: Dashboard
- Sedan: Customers list
- Sedan: Customer detail
- Sist: Links (kompletta CRUD)

### 3. Kopiera patterns från links.html
```javascript
// Debounced search pattern:
const [searchTerm, setSearchTerm] = useState('');
const debouncedSearch = useDebounce(searchTerm, 500);

useEffect(() => {
  fetchData(debouncedSearch);
}, [debouncedSearch]);
```

### 4. Använd samma data struktur
```javascript
// API Response format (från kommentarer):
{
  items: [...],      // Data array
  total: number,     // Total count
  page: number,      // Current page
  limit: number,     // Items per page
  total_pages: number
}
```

---

## 🎯 Next Steps

### Backend Developer:
1. ✅ Öppna `index.html` i browser
2. ✅ Klicka igenom alla sidor
3. ✅ Läs API kommentarerna i varje fil
4. ✅ Implementera endpoints en sida i taget
5. ✅ Testa med mock data först
6. ✅ Koppla till databas
7. ✅ Lägg till styling från React components

### Frontend Developer:
1. ✅ Se strukturen i wireframes
2. ✅ Kopiera layout och element
3. ✅ Lägg till styling från `/gui/frontend/src/components`
4. ✅ Koppla till backend endpoints
5. ✅ Testa alla interactions

---

## 📚 Relation till React App

```
/wireframes/links.html
    ↓ (samma struktur)
/gui/frontend/src/pages/Links.tsx
    ↓ (styling från)
/gui/frontend/src/components/common/
/gui/frontend/src/components/links/
```

**Wireframes = Struktur (skelett)**  
**React Components = Styling + Funktionalitet (kött)**  
**Backend API = Data (hjärtat)**

---

## ✅ Checklist för Implementation

### Per sida:
- [ ] Öppnat wireframe i browser
- [ ] Läst API kommentarer
- [ ] Implementerat alla endpoints
- [ ] Testat med mock data
- [ ] Kopplat till databas
- [ ] Verifierat att all data visas
- [ ] Lagt till error handling
- [ ] Lagt till loading states
- [ ] Lagt till styling
- [ ] Testat alla interactions

---

## 🎊 Summary

**Totalt skapade filer:** 9  
**Total kod:** ~2,000 rader HTML/CSS  
**Sidor dokumenterade:** 7  
**API endpoints specificerade:** 39+  
**Patterns demonstrerade:** 12+

**Status:** ✅ 100% Complete - Ready for backend implementation!

---

## 📞 Support

Om något är oklart:
1. Öppna `index.html` för översikt
2. Läs kommentarerna i varje HTML fil
3. Kolla `/gui/frontend/PATTERNS_COMPLETE.md` för React patterns
4. Se `/MIGRATION_TO_FIGMA_STRUCTURE.md` för API struktur

**Allt du behöver för att implementera backend finns nu dokumenterat!** 🚀
