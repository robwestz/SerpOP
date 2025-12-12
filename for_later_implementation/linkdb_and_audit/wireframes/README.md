# HTML Wireframes - LinkDB GUI

## 📋 Purpose

Dessa HTML-filer är **skelett/wireframes** av varje sida i LinkDB GUI.
De innehåller **ENDAST struktur och placering** - ingen design eller styling.

## 🎯 Använd dessa för:

1. **Backend Implementation** - Se exakt vilka element och data som behövs
2. **API Planning** - Se vilka endpoints som krävs
3. **Database Schema** - Förstå vilka fält som behövs
4. **Testing** - Verifiera att all funktionalitet finns

## 📁 Filer

```
wireframes/
├── README.md                    (detta dokument)
├── _base-layout.html           (mall för alla sidor - sidebar + header)
├── dashboard.html              (Dashboard med KPI cards)
├── customers.html              (Customer list med filters)
├── customer-detail.html        (Customer detail med tabs)
├── links.html                  (Links CRUD page)
├── analysis.html               (Analysis page)
├── reports.html                (Reports page)
└── style.css                   (minimal CSS för layout)
```

## 🔧 Hur man använder

### Öppna i browser:
```bash
cd wireframes
open dashboard.html  # Mac
start dashboard.html # Windows
```

### Eller starta en lokal server:
```bash
python -m http.server 8000
# Gå till http://localhost:8000/dashboard.html
```

## 📝 Notation i filerna

Varje element är märkt med:
- `[BUTTON: Text]` - Knapp med text
- `[INPUT: Placeholder]` - Input field
- `[TABLE: Columns]` - Tabell med kolumner
- `[CARD: Title]` - Card/box med titel
- `<!-- COMMENT -->` - Förklaring av vad som ska vara här

## 🎨 Design Comes Later

Dessa wireframes har:
- ✅ Korrekt HTML struktur
- ✅ Alla element på rätt plats
- ✅ Alla knappar, inputs, tables
- ✅ Kommentarer om funktionalitet
- ❌ Inga färger
- ❌ Inga bilder
- ❌ Ingen avancerad CSS
- ❌ Ingen JavaScript

Design och funktionalitet läggs till senare när strukturen är implementerad!

## 🔍 Vad varje sida innehåller

### 1. dashboard.html
- Page header
- 4 KPI cards (Total Customers, Total Links, Active Links, Growth)
- Recent Activity list
- Chart placeholders

### 2. customers.html
- Page header med Add/Export knappar
- Filters (Search, Status dropdown, Date range)
- Table med alla columns
- Pagination
- Bulk actions bar

### 3. customer-detail.html
- Customer header (brand, domain, edit button)
- Tab navigation (5 tabs)
- Tab content (switches based on active tab)
  - Overview: KPI cards + recent links
  - Links: CRUD table
  - Analytics: Charts
  - Notes: Notes list
  - Activity: Timeline

### 4. links.html
- Page header
- Filters (Search, Date range, Clear)
- Bulk actions bar
- Links table (selectable rows)
- Pagination
- Modals (Add Link, Delete Confirm)

### 5. analysis.html
- Analysis filters
- Chart placeholders
- Metrics

### 6. reports.html
- Report generator
- Export options
- Report list

## 🚀 Next Steps

1. ✅ Öppna varje HTML fil i browser
2. ✅ Se strukturen och layouten
3. ✅ Implementera backend för varje endpoint
4. ✅ Fyll med riktig data från database
5. ✅ Lägg till styling från React components
6. ✅ Lägg till interaktivitet

## 📊 Data Requirements Per Page

Se kommentarer i varje HTML fil för:
- Vilka API endpoints som behövs
- Vilken data varje element förväntar sig
- Vilka actions/events som finns
