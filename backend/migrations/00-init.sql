-- Initialize PostgreSQL for SEO Intelligence Platform
-- This script runs on first container startup
-- TypeORM will handle table creation via DATABASE_SYNC=true

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Enable row-level security for multi-tenant isolation
ALTER DATABASE seo_platform SET row_security = on;

-- Create custom types if needed
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
        CREATE TYPE user_role AS ENUM ('owner', 'admin', 'member', 'viewer');
    END IF;
END$$;

-- Log initialization
SELECT 'Database initialized. TypeORM will create tables on backend startup.' AS status;
