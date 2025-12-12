# 🚀 Backend QuickStart Guide - LinkDB

## 📋 Overview

LinkDB är en SEO link analytics dashboard med **7 huvudsidor** och **39+ API endpoints**.

### Projekt-struktur:
```
/wireframes/              ← HTML wireframes (DETTA)
/gui/frontend/            ← React frontend (färdigt)
/backend/                 ← DIN KOD HÄR
/DATABASE_SCHEMA.sql      ← Databas-schema
/API_CONTRACT.yaml        ← OpenAPI spec
```

---

## 🎯 Quick Start (5 minuter)

### 1. Öppna wireframes
```bash
cd wireframes
open index.html  # Se hela översikten
```

### 2. Läs DATABASE_SCHEMA.sql
```bash
cat DATABASE_SCHEMA.sql
# → Se alla tabeller och relationer
```

### 3. Importera API spec
```bash
# Öppna API_CONTRACT.yaml i Swagger Editor:
# https://editor.swagger.io/
# Paste innehållet från API_CONTRACT.yaml
```

### 4. Börja implementera
```bash
# Rekommenderad ordning (se nedan)
```

---

## 📊 Database Overview

### Core Tables (4st):
```
customers       → Kunder (brand, domain, status)
links           → Backlinks (publisher, target, anchor, date)
users           → Användare (admin/user)
reports         → Genererade rapporter
```

### Stats/Cache Tables (valfritt):
```
customer_stats  → Pre-calculated metrics
daily_stats     → Daily aggregates
```

**Se `DATABASE_SCHEMA.sql` för fullständig schema!**

---

## 🔥 Implementation Priority (Rekommenderad ordning)

### **Phase 1: Foundation (Dag 1-2)**

#### 1.1 Setup Database
```bash
# PostgreSQL recommended
createdb linkdb
psql linkdb < DATABASE_SCHEMA.sql
# → Alla tabeller + example data skapas
```

#### 1.2 Auth & Users
```
Endpoint: GET /api/auth/me
File: wireframes/_base-layout.html
Priority: 🔴 CRITICAL (behövs för alla sidor)

Returns: {
  id: 1,
  name: "John Doe",
  email: "john@example.com",
  avatar_url: null,
  role: "admin"
}
```

#### 1.3 Basic CRUD - Customers
```
Endpoints (6st):
  GET    /api/customers              (list)
  GET    /api/customers/:id          (detail)
  POST   /api/customers              (create)
  PUT    /api/customers/:id          (update)
  DELETE /api/customers/:id          (delete)
  POST   /api/customers/bulk-delete  (bulk delete)

File: wireframes/customers.html
Priority: 🔴 CRITICAL

Test med: curl, Postman, eller Thunder Client
```

---

### **Phase 2: Core Features (Dag 3-4)**

#### 2.1 Links CRUD (VIKTIGASTE!)
```
Endpoints (6st):
  GET    /api/links
  GET    /api/links/:id
  POST   /api/links
  PUT    /api/links/:id
  DELETE /api/links/:id
  POST   /api/links/bulk-delete

File: wireframes/links.html
Priority: 🔴 CRITICAL

Special notes:
  - Debounced search (handle search param)
  - Date range filtering
  - Sorting (sort & order params)
  - Pagination (page & limit params)
  - Validation (se API_CONTRACT.yaml)
```

**Validation Rules:**
```javascript
publisher_domain:
  - Required
  - Regex: /^[a-zA-Z0-9][a-zA-Z0-9-]{0,61}[a-zA-Z0-9]?\.([a-zA-Z]{2,}\.?)+$/
  - Error: "Enter a valid domain (e.g., example.com)"

target_url:
  - Required
  - Valid URL format
  - Error: "Enter a valid URL (include http:// or https://)"

anchor_text:
  - Required
  - Min length: 3
  - Error: "Anchor text must be at least 3 characters"

published_date:
  - Required
  - Format: YYYY-MM-DD
  - Cannot be future
  - Error: "Date cannot be in the future"
```

#### 2.2 Dashboard Stats
```
Endpoints (5st):
  GET /api/dashboard/stats
  GET /api/dashboard/link-growth
  GET /api/dashboard/customer-distribution
  GET /api/dashboard/recent-activity
  GET /api/dashboard/top-performers

File: wireframes/dashboard.html
Priority: 🟡 IMPORTANT

Tips: Cache results for 5-10 min
```

---

### **Phase 3: Analytics (Dag 5-6)**

#### 3.1 Customer Analytics
```
Endpoints (9st):
  GET /api/customers/:id/stats
  GET /api/customers/:id/links/recent
  GET /api/customers/:id/analytics/growth
  GET /api/customers/:id/analytics/publishers
  GET /api/customers/:id/analytics/anchors
  GET /api/customers/:id/analytics/quality
  GET /api/customers/:id/activity
  GET /api/customers/:id/notes
  ... etc

File: wireframes/customer-detail.html
Priority: 🟡 IMPORTANT

Tips: Use SQL aggregation functions
```

#### 3.2 Advanced Analysis
```
Endpoints (6st):
  GET /api/analysis/overview
  GET /api/analysis/temporal
  GET /api/analysis/anchors
  GET /api/analysis/domain-quality
  GET /api/analysis/publishers
  GET /api/analysis/insights

File: wireframes/analysis.html
Priority: 🟢 NICE TO HAVE
```

---

### **Phase 4: Reports & Export (Dag 7)**

#### 4.1 Reports
```
Endpoints (4st):
  POST   /api/reports/generate
  GET    /api/reports
  GET    /api/reports/:id/download
  DELETE /api/reports/:id

File: wireframes/reports.html
Priority: 🟢 NICE TO HAVE

Tips:
  - Generate async (use job queue)
  - Store files in S3 or local storage
  - Return download URL
```

#### 4.2 CSV Export
```
Endpoints:
  GET /api/customers/export
  GET /api/links/export

Priority: 🟢 NICE TO HAVE

Tips:
  - Stream large datasets
  - Include filters in filename
  - Set proper Content-Type headers
```

---

## 🧪 Testing Strategy

### 1. Unit Tests (Per endpoint)
```javascript
// Example: Test customers list
describe('GET /api/customers', () => {
  it('should return paginated customers', async () => {
    const res = await request(app)
      .get('/api/customers?page=1&limit=20')
      .expect(200);
    
    expect(res.body).toHaveProperty('customers');
    expect(res.body).toHaveProperty('total');
    expect(res.body.customers.length).toBeLessThanOrEqual(20);
  });

  it('should filter by search term', async () => {
    const res = await request(app)
      .get('/api/customers?search=acme')
      .expect(200);
    
    const allMatch = res.body.customers.every(c => 
      c.brand.toLowerCase().includes('acme') ||
      c.domain.toLowerCase().includes('acme')
    );
    expect(allMatch).toBe(true);
  });
});
```

### 2. Integration Tests
```javascript
// Test complete flow: Create → Read → Update → Delete
describe('Customers CRUD flow', () => {
  it('should handle full lifecycle', async () => {
    // Create
    const created = await request(app)
      .post('/api/customers')
      .send({ brand: 'Test Corp', domain: 'test.com' })
      .expect(201);
    
    const id = created.body.customer_id;
    
    // Read
    await request(app)
      .get(`/api/customers/${id}`)
      .expect(200);
    
    // Update
    await request(app)
      .put(`/api/customers/${id}`)
      .send({ brand: 'Updated Corp' })
      .expect(200);
    
    // Delete
    await request(app)
      .delete(`/api/customers/${id}`)
      .expect(200);
  });
});
```

### 3. Mock Data Testing
```sql
-- Use example data from DATABASE_SCHEMA.sql
-- Already includes:
-- - 3 customers
-- - 10 links
-- - 1 user
-- - Sample stats

-- Start with this, then add more
```

---

## 📡 API Patterns

### Pattern 1: Pagination
```javascript
// All list endpoints should support:
GET /api/customers?page=1&limit=20

// Return format:
{
  "customers": [...],      // Data array
  "total": 147,            // Total count
  "page": 1,               // Current page
  "limit": 20,             // Items per page
  "total_pages": 8         // Calculated: ceil(total/limit)
}
```

### Pattern 2: Filtering
```javascript
// Support multiple filters:
GET /api/customers?search=acme&status=active&date_from=2024-01-01

// Filters should be AND combined
// Search should check multiple fields (brand, domain)
```

### Pattern 3: Sorting
```javascript
// Support column sorting:
GET /api/customers?sort=brand&order=asc

// Valid sort values: column names
// Valid order values: asc, desc
```

### Pattern 4: Error Response
```javascript
// Consistent error format:
{
  "error": true,
  "message": "Customer not found",
  "code": "CUSTOMER_NOT_FOUND",
  "status": 404
}

// HTTP Status codes:
// 200: Success
// 201: Created
// 400: Validation error
// 404: Not found
// 500: Server error
```

### Pattern 5: Validation Error
```javascript
// Field-level errors:
{
  "error": true,
  "message": "Validation failed",
  "code": "VALIDATION_ERROR",
  "status": 400,
  "fields": {
    "domain": "Enter a valid domain (e.g., example.com)",
    "published_date": "Date cannot be in the future"
  }
}
```

---

## 🔧 Tech Stack Recommendations

### Backend Framework:
- **Node.js + Express** (recommended for quick start)
- **Python + FastAPI** (good for data analysis)
- **Ruby on Rails** (full-stack convention)
- **Go + Gin** (high performance)

### Database:
- **PostgreSQL** (recommended - best for analytics)
- MySQL (alternative)
- SQLite (development only)

### ORM:
- **Prisma** (Node.js - type-safe)
- **SQLAlchemy** (Python)
- **ActiveRecord** (Rails)
- **GORM** (Go)

### Caching:
- **Redis** (recommended for stats)
- In-memory (simple start)

### File Storage:
- **AWS S3** (production)
- Local filesystem (development)

---

## 📈 Performance Tips

### 1. Database Indexes
```sql
-- Already in DATABASE_SCHEMA.sql:
CREATE INDEX idx_links_customer ON links(customer_id);
CREATE INDEX idx_links_publisher ON links(publisher_domain);
CREATE INDEX idx_links_date ON links(published_date);
CREATE INDEX idx_customers_status ON customers(status);

-- Add more as needed based on queries
```

### 2. Query Optimization
```javascript
// BAD: N+1 queries
const customers = await db.customers.findAll();
for (const customer of customers) {
  customer.linkCount = await db.links.count({ 
    where: { customer_id: customer.id } 
  });
}

// GOOD: Single query with JOIN/aggregate
const customers = await db.customers.findAll({
  include: [{
    model: db.links,
    attributes: [[db.fn('COUNT', db.col('id')), 'linkCount']]
  }],
  group: ['customers.id']
});
```

### 3. Caching Strategy
```javascript
// Cache expensive dashboard stats
const stats = await redis.get('dashboard:stats');
if (!stats) {
  const calculated = await calculateDashboardStats();
  await redis.setex('dashboard:stats', 300, JSON.stringify(calculated)); // 5 min
  return calculated;
}
return JSON.parse(stats);
```

### 4. Pagination Limit
```javascript
// Prevent huge page sizes
const limit = Math.min(req.query.limit || 20, 100); // Max 100 items
```

---

## 🐛 Common Gotchas

### 1. Date Handling
```javascript
// ALWAYS use ISO 8601 format
published_date: "2024-01-15"  // ✅ Good
published_date: "15/01/2024"  // ❌ Bad

// In responses:
created_at: "2024-01-15T10:30:00Z"  // ✅ ISO 8601 with timezone
```

### 2. Domain Validation
```javascript
// Strip protocol and paths
input: "https://example.com/path" 
saved: "example.com"  // ✅ Just domain

// Normalize to lowercase
saved: "example.com"   // ✅ Good
saved: "Example.COM"   // ❌ Bad
```

### 3. SQL Injection
```javascript
// NEVER do this:
db.query(`SELECT * FROM customers WHERE brand = '${req.query.search}'`); // ❌

// Use parameterized queries:
db.query('SELECT * FROM customers WHERE brand = ?', [req.query.search]); // ✅
```

### 4. Empty Results
```javascript
// Return empty array, not null
{
  customers: [],      // ✅ Good
  total: 0
}

// NOT:
{
  customers: null,    // ❌ Bad
  total: 0
}
```

---

## 📚 File Reference

### Where to find what:
```
API specs          → /wireframes/API_CONTRACT.yaml
Database schema    → /wireframes/DATABASE_SCHEMA.sql
Page structures    → /wireframes/*.html
Frontend patterns  → /gui/frontend/PATTERNS_COMPLETE.md
React components   → /gui/frontend/src/components/
Design system      → /styles/design_prompt.md
```

### Quick Links:
```
Dashboard endpoints    → wireframes/dashboard.html (bottom comments)
Customers CRUD         → wireframes/customers.html (bottom comments)
Links CRUD (REFERENS)  → wireframes/links.html (bottom comments)
Customer analytics     → wireframes/customer-detail.html (bottom comments)
Analysis endpoints     → wireframes/analysis.html (bottom comments)
Reports endpoints      → wireframes/reports.html (bottom comments)
```

---

## 🎯 MVP Checklist (Minimum Viable Product)

### Week 1: Core Features
- [ ] Database setup (PostgreSQL)
- [ ] Auth endpoint (GET /api/auth/me)
- [ ] Customers CRUD (6 endpoints)
- [ ] Links CRUD (6 endpoints)
- [ ] Dashboard stats (5 endpoints)

### Week 2: Analytics
- [ ] Customer detail stats (9 endpoints)
- [ ] Basic analytics (3 endpoints)
- [ ] CSV export (2 endpoints)

### Week 3: Polish
- [ ] Error handling
- [ ] Validation
- [ ] Tests (>80% coverage)
- [ ] Documentation
- [ ] Performance optimization

### Week 4: Advanced
- [ ] Reports generation
- [ ] Advanced analysis
- [ ] Caching
- [ ] Monitoring

---

## 🚀 Getting Started NOW

### Step 1: Setup (10 min)
```bash
# Create database
createdb linkdb

# Import schema
psql linkdb < wireframes/DATABASE_SCHEMA.sql

# Verify tables
psql linkdb -c "\dt"
# Should show: customers, links, users, reports
```

### Step 2: First Endpoint (30 min)
```javascript
// GET /api/auth/me
app.get('/api/auth/me', async (req, res) => {
  // For now, return mock user
  res.json({
    id: 1,
    name: "John Doe",
    email: "john@example.com",
    avatar_url: null,
    role: "admin"
  });
});

// Test it:
// curl http://localhost:3000/api/auth/me
```

### Step 3: Customers List (1 hour)
```javascript
// GET /api/customers
app.get('/api/customers', async (req, res) => {
  const { page = 1, limit = 20, search, status } = req.query;
  
  // Build query
  let query = 'SELECT * FROM customers WHERE 1=1';
  const params = [];
  
  if (search) {
    query += ' AND (brand ILIKE ? OR domain ILIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }
  
  if (status) {
    query += ' AND status = ?';
    params.push(status);
  }
  
  // Get total count
  const totalResult = await db.query(query, params);
  const total = totalResult.length;
  
  // Add pagination
  const offset = (page - 1) * limit;
  query += ` LIMIT ? OFFSET ?`;
  params.push(limit, offset);
  
  // Execute
  const customers = await db.query(query, params);
  
  res.json({
    customers,
    total,
    page: parseInt(page),
    limit: parseInt(limit),
    total_pages: Math.ceil(total / limit)
  });
});
```

### Step 4: Test with Frontend (5 min)
```bash
# Start backend
npm start  # or python app.py, etc.

# Open frontend
cd gui/frontend
npm run dev

# Navigate to http://localhost:5173/customers
# Should see customers list!
```

---

## 🎊 Summary

**Total Endpoints:** 39+  
**Priority Order:** Auth → Customers → Links → Dashboard → Analytics → Reports  
**Estimated Time:** 2-4 weeks for full implementation  
**MVP Time:** 1 week for core features  

**Start with:**
1. Database setup (DATABASE_SCHEMA.sql)
2. Auth endpoint
3. Customers CRUD
4. Links CRUD
5. Dashboard stats

**Everything you need is documented!** 🚀

---

## 📞 Need Help?

1. Check `/wireframes/index.html` for overview
2. Read API comments in each `.html` file
3. See `API_CONTRACT.yaml` for detailed specs
4. Check `DATABASE_SCHEMA.sql` for data structure
5. Look at React frontend for expected behavior

**You got this! 💪**
