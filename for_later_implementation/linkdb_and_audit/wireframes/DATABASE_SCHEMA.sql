-- ============================================
-- LinkDB - Complete Database Schema
-- PostgreSQL 12+
-- ============================================

-- Drop existing tables (for fresh install)
DROP TABLE IF EXISTS reports CASCADE;
DROP TABLE IF EXISTS activity_log CASCADE;
DROP TABLE IF EXISTS notes CASCADE;
DROP TABLE IF EXISTS customer_stats CASCADE;
DROP TABLE IF EXISTS links CASCADE;
DROP TABLE IF EXISTS customers CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- ============================================
-- CORE TABLES
-- ============================================

-- Users (Authentication)
CREATE TABLE users (
  user_id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255),
  avatar_url TEXT,
  role VARCHAR(50) DEFAULT 'user', -- 'admin' or 'user'
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Customers
CREATE TABLE customers (
  customer_id SERIAL PRIMARY KEY,
  brand VARCHAR(255) NOT NULL,
  domain VARCHAR(255) NOT NULL,
  canonical_root VARCHAR(255),
  status VARCHAR(50) DEFAULT 'active', -- 'active', 'trial', 'inactive'
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_by INTEGER REFERENCES users(user_id)
);

-- Links (Backlinks)
CREATE TABLE links (
  link_id SERIAL PRIMARY KEY,
  customer_id INTEGER REFERENCES customers(customer_id) ON DELETE CASCADE,
  publisher_domain VARCHAR(255) NOT NULL,
  target_url TEXT NOT NULL,
  anchor_text TEXT NOT NULL,
  published_date DATE NOT NULL,
  
  -- Optional metadata
  link_type VARCHAR(50), -- 'dofollow', 'nofollow', etc.
  link_status VARCHAR(50) DEFAULT 'active', -- 'active', 'broken', 'removed'
  domain_authority INTEGER,
  domain_rating INTEGER,
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_by INTEGER REFERENCES users(user_id),
  
  -- Constraints
  CONSTRAINT valid_date CHECK (published_date <= CURRENT_DATE)
);

-- Notes (for customer notes)
CREATE TABLE notes (
  note_id SERIAL PRIMARY KEY,
  customer_id INTEGER REFERENCES customers(customer_id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_by INTEGER REFERENCES users(user_id)
);

-- Activity Log (audit trail)
CREATE TABLE activity_log (
  activity_id SERIAL PRIMARY KEY,
  customer_id INTEGER REFERENCES customers(customer_id) ON DELETE SET NULL,
  link_id INTEGER REFERENCES links(link_id) ON DELETE SET NULL,
  user_id INTEGER REFERENCES users(user_id) ON DELETE SET NULL,
  
  action_type VARCHAR(50) NOT NULL, -- 'create', 'update', 'delete', 'import', etc.
  entity_type VARCHAR(50) NOT NULL, -- 'customer', 'link', 'report', etc.
  description TEXT,
  metadata JSONB, -- Additional data about the action
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Reports (generated reports)
CREATE TABLE reports (
  report_id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  report_type VARCHAR(50) NOT NULL, -- 'monthly', 'customer', 'quality', etc.
  customer_id INTEGER REFERENCES customers(customer_id) ON DELETE SET NULL,
  
  -- Date range
  date_from DATE,
  date_to DATE,
  
  -- File info
  format VARCHAR(10) NOT NULL, -- 'pdf', 'excel', 'csv'
  file_path TEXT,
  file_size INTEGER, -- bytes
  download_url TEXT,
  
  -- Configuration (what sections included)
  config JSONB,
  
  generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  generated_by INTEGER REFERENCES users(user_id)
);

-- ============================================
-- OPTIONAL: PRE-CALCULATED STATS (for performance)
-- ============================================

-- Customer Stats (updated via trigger or cron)
CREATE TABLE customer_stats (
  customer_id INTEGER PRIMARY KEY REFERENCES customers(customer_id) ON DELETE CASCADE,
  
  -- Counts
  total_links INTEGER DEFAULT 0,
  total_publishers INTEGER DEFAULT 0,
  total_target_urls INTEGER DEFAULT 0,
  
  -- Quality metrics
  avg_domain_authority DECIMAL(5,2),
  avg_domain_rating DECIMAL(5,2),
  quality_score DECIMAL(3,1), -- 0-10 scale
  
  -- Growth
  growth_rate DECIMAL(5,2), -- percentage
  
  -- Dates
  first_link_date DATE,
  last_link_date DATE,
  
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- INDEXES (for query performance)
-- ============================================

-- Links indexes (most queried)
CREATE INDEX idx_links_customer ON links(customer_id);
CREATE INDEX idx_links_publisher ON links(publisher_domain);
CREATE INDEX idx_links_date ON links(published_date);
CREATE INDEX idx_links_status ON links(link_status);
CREATE INDEX idx_links_created ON links(created_at);

-- Customers indexes
CREATE INDEX idx_customers_status ON customers(status);
CREATE INDEX idx_customers_domain ON customers(domain);
CREATE INDEX idx_customers_brand ON customers(brand);

-- Full-text search indexes (PostgreSQL specific)
CREATE INDEX idx_customers_search ON customers USING gin(to_tsvector('english', brand || ' ' || domain));
CREATE INDEX idx_links_anchor_search ON links USING gin(to_tsvector('english', anchor_text));

-- Activity log indexes
CREATE INDEX idx_activity_customer ON activity_log(customer_id);
CREATE INDEX idx_activity_user ON activity_log(user_id);
CREATE INDEX idx_activity_date ON activity_log(created_at);

-- Reports indexes
CREATE INDEX idx_reports_customer ON reports(customer_id);
CREATE INDEX idx_reports_generated ON reports(generated_at);

-- ============================================
-- FUNCTIONS & TRIGGERS
-- ============================================

-- Function: Update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers: Auto-update updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_customers_updated_at BEFORE UPDATE ON customers
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_links_updated_at BEFORE UPDATE ON links
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_notes_updated_at BEFORE UPDATE ON notes
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function: Update customer stats (called after link insert/delete)
CREATE OR REPLACE FUNCTION refresh_customer_stats(cust_id INTEGER)
RETURNS VOID AS $$
BEGIN
  INSERT INTO customer_stats (customer_id, total_links, total_publishers, total_target_urls, 
                               avg_domain_authority, avg_domain_rating,
                               first_link_date, last_link_date, updated_at)
  SELECT 
    cust_id,
    COUNT(*) as total_links,
    COUNT(DISTINCT publisher_domain) as total_publishers,
    COUNT(DISTINCT target_url) as total_target_urls,
    AVG(domain_authority) as avg_da,
    AVG(domain_rating) as avg_dr,
    MIN(published_date) as first_link,
    MAX(published_date) as last_link,
    CURRENT_TIMESTAMP
  FROM links
  WHERE customer_id = cust_id
  ON CONFLICT (customer_id) 
  DO UPDATE SET
    total_links = EXCLUDED.total_links,
    total_publishers = EXCLUDED.total_publishers,
    total_target_urls = EXCLUDED.total_target_urls,
    avg_domain_authority = EXCLUDED.avg_domain_authority,
    avg_domain_rating = EXCLUDED.avg_domain_rating,
    first_link_date = EXCLUDED.first_link_date,
    last_link_date = EXCLUDED.last_link_date,
    updated_at = CURRENT_TIMESTAMP;
END;
$$ LANGUAGE plpgsql;

-- Trigger: Auto-update customer stats on link changes
CREATE OR REPLACE FUNCTION trigger_refresh_customer_stats()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    PERFORM refresh_customer_stats(OLD.customer_id);
  ELSE
    PERFORM refresh_customer_stats(NEW.customer_id);
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_customer_stats_on_link_change
AFTER INSERT OR UPDATE OR DELETE ON links
FOR EACH ROW EXECUTE FUNCTION trigger_refresh_customer_stats();

-- ============================================
-- VIEWS (for common queries)
-- ============================================

-- View: Customer list with stats
CREATE OR REPLACE VIEW v_customers_with_stats AS
SELECT 
  c.customer_id,
  c.brand,
  c.domain,
  c.canonical_root,
  c.status,
  c.created_at,
  c.updated_at,
  COALESCE(s.total_links, 0) as total_links,
  COALESCE(s.total_publishers, 0) as total_publishers,
  COALESCE(s.avg_domain_authority, 0) as avg_domain_authority,
  COALESCE(s.avg_domain_rating, 0) as avg_domain_rating,
  s.first_link_date,
  s.last_link_date
FROM customers c
LEFT JOIN customer_stats s ON c.customer_id = s.customer_id;

-- View: Recent activity with details
CREATE OR REPLACE VIEW v_recent_activity AS
SELECT 
  a.activity_id,
  a.action_type,
  a.entity_type,
  a.description,
  a.created_at,
  u.name as user_name,
  c.brand as customer_brand,
  l.publisher_domain
FROM activity_log a
LEFT JOIN users u ON a.user_id = u.user_id
LEFT JOIN customers c ON a.customer_id = c.customer_id
LEFT JOIN links l ON a.link_id = l.link_id
ORDER BY a.created_at DESC;

-- ============================================
-- EXAMPLE DATA (for testing)
-- ============================================

-- Insert default user
INSERT INTO users (email, name, role, password_hash) VALUES
('admin@linkdb.com', 'Admin User', 'admin', '$2b$10$dummy_hash_replace_in_production'),
('john@linkdb.com', 'John Doe', 'user', '$2b$10$dummy_hash_replace_in_production');

-- Insert example customers
INSERT INTO customers (brand, domain, canonical_root, status, created_by) VALUES
('Acme Corp', 'acme.com', 'https://acme.com', 'active', 1),
('Tech Inc', 'techinc.io', 'https://techinc.io', 'active', 1),
('Global Solutions', 'global.net', 'https://global.net', 'trial', 1);

-- Insert example links
INSERT INTO links (customer_id, publisher_domain, target_url, anchor_text, published_date, domain_authority, domain_rating, created_by) VALUES
-- Acme Corp links
(1, 'techcrunch.com', 'https://acme.com/products/innovative-solution', 'innovative solution for modern businesses', '2024-01-15', 92, 91, 1),
(1, 'forbes.com', 'https://acme.com/about', 'leading provider in the industry', '2024-01-14', 95, 94, 1),
(1, 'wired.com', 'https://acme.com/blog/tech-trends', 'industry expert with proven track record', '2024-01-13', 89, 88, 1),
(1, 'theverge.com', 'https://acme.com/products', 'cutting-edge technology solutions', '2024-01-12', 87, 86, 1),

-- Tech Inc links
(2, 'techradar.com', 'https://techinc.io/services', 'comprehensive tech services', '2024-01-11', 78, 79, 1),
(2, 'arstechnica.com', 'https://techinc.io/about', 'pioneering tech company', '2024-01-10', 82, 83, 1),
(2, 'zdnet.com', 'https://techinc.io/blog/ai-innovations', 'AI innovation leaders', '2024-01-09', 76, 77, 1),

-- Global Solutions links
(3, 'businessinsider.com', 'https://global.net/solutions', 'global business solutions', '2024-01-08', 88, 87, 1),
(3, 'entrepreneur.com', 'https://global.net/about', 'trusted global partner', '2024-01-07', 72, 73, 1),
(3, 'inc.com', 'https://global.net/case-studies', 'proven success stories', '2024-01-06', 74, 75, 1);

-- Insert example activity
INSERT INTO activity_log (customer_id, link_id, user_id, action_type, entity_type, description) VALUES
(1, 1, 1, 'create', 'link', 'Added link from techcrunch.com'),
(1, 2, 1, 'create', 'link', 'Added link from forbes.com'),
(1, NULL, 1, 'update', 'customer', 'Updated customer information');

-- Insert example notes
INSERT INTO notes (customer_id, content, created_by) VALUES
(1, 'Focus on tech news sites for Q1 2024', 1),
(2, 'Reached out about partnership opportunities', 1);

-- Refresh all customer stats
SELECT refresh_customer_stats(customer_id) FROM customers;

-- ============================================
-- UTILITY QUERIES (for reference)
-- ============================================

-- Get customer with link count
-- SELECT * FROM v_customers_with_stats WHERE customer_id = 1;

-- Get links with customer info
-- SELECT l.*, c.brand, c.domain 
-- FROM links l 
-- JOIN customers c ON l.customer_id = c.customer_id 
-- WHERE l.published_date >= '2024-01-01'
-- ORDER BY l.published_date DESC;

-- Get top publishers by link count
-- SELECT publisher_domain, COUNT(*) as link_count
-- FROM links
-- GROUP BY publisher_domain
-- ORDER BY link_count DESC
-- LIMIT 10;

-- Get anchor text distribution
-- SELECT anchor_text, COUNT(*) as count
-- FROM links
-- WHERE customer_id = 1
-- GROUP BY anchor_text
-- ORDER BY count DESC
-- LIMIT 10;

-- Get monthly link growth
-- SELECT 
--   DATE_TRUNC('month', published_date) as month,
--   COUNT(*) as link_count
-- FROM links
-- WHERE customer_id = 1
-- GROUP BY month
-- ORDER BY month;

-- Search customers (full-text)
-- SELECT * FROM customers
-- WHERE to_tsvector('english', brand || ' ' || domain) 
--       @@ to_tsquery('english', 'acme | tech');

-- ============================================
-- MAINTENANCE
-- ============================================

-- Analyze tables (update statistics for query planner)
ANALYZE users;
ANALYZE customers;
ANALYZE links;
ANALYZE notes;
ANALYZE activity_log;
ANALYZE reports;
ANALYZE customer_stats;

-- ============================================
-- BACKUP & RESTORE COMMANDS
-- ============================================

-- Backup database:
-- pg_dump linkdb > linkdb_backup.sql

-- Restore database:
-- psql linkdb < linkdb_backup.sql

-- ============================================
-- NOTES FOR DEVELOPERS
-- ============================================

/*
1. PRIMARY KEYS:
   - All tables use SERIAL for auto-increment IDs
   - Format: {table_name}_id (e.g., customer_id, link_id)

2. FOREIGN KEYS:
   - ON DELETE CASCADE: Deleting customer deletes all links
   - ON DELETE SET NULL: Deleting customer keeps activity log but sets customer_id to NULL

3. TIMESTAMPS:
   - created_at: Set automatically on INSERT
   - updated_at: Updated automatically on UPDATE via trigger

4. INDEXES:
   - Optimized for common queries (customer lookup, link search, date range)
   - Full-text search available for brand, domain, anchor text

5. STATS TABLE:
   - customer_stats is auto-updated via trigger
   - Use this for dashboard KPIs (faster than aggregating on-the-fly)
   - Can be refreshed manually: SELECT refresh_customer_stats(customer_id);

6. VALIDATION:
   - published_date cannot be in future (CHECK constraint)
   - Add more constraints as needed

7. PERFORMANCE:
   - Use prepared statements to prevent SQL injection
   - Use pagination (LIMIT/OFFSET) for large datasets
   - Cache dashboard stats in Redis for 5-10 minutes
   - Use EXPLAIN ANALYZE to optimize slow queries

8. SECURITY:
   - NEVER store plain-text passwords (use bcrypt)
   - Use parameterized queries (prevent SQL injection)
   - Implement row-level security if multi-tenant
*/

-- ============================================
-- END OF SCHEMA
-- ============================================

SELECT 'Database schema created successfully!' as message;
SELECT 'Tables created: ' || COUNT(*) || ' tables' as status 
FROM information_schema.tables 
WHERE table_schema = 'public' AND table_type = 'BASE TABLE';
