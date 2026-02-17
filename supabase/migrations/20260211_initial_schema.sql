-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Department table
CREATE TABLE departments (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Users table (extends Supabase auth.users)
CREATE TABLE users (
  id UUID REFERENCES auth.users PRIMARY KEY,
  email TEXT NOT NULL,
  full_name TEXT,
  department_id UUID REFERENCES departments(id),
  role TEXT CHECK (role IN ('admin', 'researcher', 'viewer')) DEFAULT 'viewer',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 3. Asset types enum
CREATE TYPE asset_type AS ENUM ('sensor', 'server', 'gpu', 'dataset', 'other');

-- 4. Asset status enum
CREATE TYPE asset_status AS ENUM ('available', 'in_use', 'maintenance', 'retired');

-- 5. Assets table
CREATE TABLE assets (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL,
  type asset_type NOT NULL,
  status asset_status DEFAULT 'available',
  owner_id UUID REFERENCES users(id),
  department_id UUID REFERENCES departments(id),
  description TEXT,
  location TEXT,
  purchase_date DATE,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 6. Maintenance logs
CREATE TABLE maintenance_logs (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  asset_id UUID REFERENCES assets(id) ON DELETE CASCADE,
  performed_by UUID REFERENCES users(id),
  description TEXT NOT NULL,
  scheduled_date DATE,
  completed_date DATE,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 7. Audit logs audit_logs (GDPR compliance)
CREATE TABLE audit_logs (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES users(id),
  action TEXT NOT NULL, -- 'created', 'updated', 'deleted', 'viewed'
  table_name TEXT NOT NULL,
  record_id UUID,
  old_values JSONB,
  new_values JSONB,
  ip_address INET,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes for performance
CREATE INDEX idx_assets_department ON assets(department_id);
CREATE INDEX idx_assets_owner ON assets(owner_id);
CREATE INDEX idx_maintenance_logs_assets ON maintenance_logs(asset_id);
CREATE INDEX idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_created ON audit_logs(created_at DESC);
