-- ============================================
-- Enable RLS on all tables (locks all access)
-- ============================================
ALTER TABLE departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE maintenance_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- ============================================
-- ASSETS TABLE POLICIES
-- ============================================

-- Policy 1: Users can view their own department's asset
CREATE POLICY "User can view department assets" on assets
  FOR SELECT
  USING (
    department_id IN (
        SELECT department_id FROM users WHERE id = auth.uid()
    )
  );

-- Policy 2: Admins can do anything
CREATE POLICY "Admins have full access" ON assets
  FOR ALL
  USING (
    EXISTS (
        SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Policy 3: Researchers can create assets in their own department
CREATE POLICY "Researchers can create assets in their own department" ON assets
  FOR INSERT
  WITH CHECK (
    department_id IN (
        SELECT department_id FROM users WHERE id = auth.uid() AND role IN ('researcher', 'admin')
    )
  );
   
-- Policy 4: Researchers can update their own assets
CREATE POLICY "Researcher can update their own assets" ON assets
  FOR UPDATE
  USING (
    department_id IN (
        SELECT department_id FROM users WHERE id = auth.uid() AND role IN ('researcher', 'admin')
    )
  ) 
  WITH CHECK (
    department_id IN (
        SELECT department_id FROM users WHERE id = auth.uid() AND role IN ('researcher', 'admin')
    )
  );

-- Policy 5: Researcher can delete their own assets
CREATE POLICY "Researcher can delete their own assets" ON assets
  FOR DELETE
  USING (
    department_id IN (
        SELECT department_id FROM users WHERE id = auth.uid() AND role IN ('researcher', 'admin')
    )
  );

-- ============================================
-- USERS TABLE POLICIES
-- ============================================ 

-- Policy 6: Users can only view their own profiles
CREATE POLICY "Users can only view their own profiles" ON users
  FOR SELECT
  USING (
    id = auth.uid()
  );

-- Policy 7: Users can update their own profiles
CREATE POLICY "Users can only update their own profiles" ON users
  FOR UPDATE
  USING (
    id = auth.uid()
  )
  WITH CHECK (
    id = auth.uid()
  );

-- Policy 8: Admins can manage all users
CREATE POLICY "Admin can manage all users" ON users
  FOR ALL
  USING (
    EXISTS (
        SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- ============================================
-- DEPARTMENTS TABLE POLICIES
-- ============================================ 

-- Policy 9: Everyone can view departments (they are not sensitive)
CREATE POLICY "Everyone can view departments" ON departments
  FOR SELECT
  USING (
    true
  );

-- Policy 10: Admins can manage departments
CREATE POLICY "Admins can manage departments" ON departments
  FOR ALL
  USING (
    EXISTS (
        SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- ============================================
-- MAINTENANCE LOGS TABLE POLICIES
-- ============================================ 

-- Policy 11: Users can view maintenance logs for the assets in their own department
CREATE POLICY "Users can view maintenance logs for the assets in their own department" ON maintenance_logs
  FOR SELECT
  USING (
    asset_id IN (
        SELECT a.id FROM assets a
        JOIN users u ON u.department_id = a.department_id
        WHERE u.id = auth.uid()
    )
  );

-- Policy 12: Admins can manage all maintenance logs
CREATE POLICY "Admins can manage all maintenance logs" ON maintenance_logs
  FOR ALL
  USING (
    EXISTS (
        SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Policy 13: Researchers can view maintenance logs for the assets in their own department
CREATE POLICY "Researchers can view maintenance logs for the assets in their own department" ON maintenance_logs
  FOR SELECT
  USING (
    asset_id IN (
        SELECT a.id FROM assets a
        JOIN users u ON u.department_id = a.department_id
        WHERE u.id = auth.uid() AND u.role = 'researcher'
    )
  );

-- Policy 14: Researchers can update maintenance logs for the assets in their own department
CREATE POLICY "Researcher can update maintenance logs for the assets in their own department" ON maintenance_logs
  FOR UPDATE
  USING (
    asset_id IN (
        SELECT a.id FROM assets a
        JOIN users u ON u.department_id = a.department_id
        WHERE u.id = auth.uid() AND u.role = 'researcher'
    )
  )
  WITH CHECK (
    asset_id IN (
        SELECT a.id FROM assets a
        JOIN users u ON u.department_id = a.department_id
        WHERE u.id = auth.uid() AND u.role = 'researcher'
    )
  );

-- ============================================
-- AUDIT LOGS TABLE POLICIES
-- ============================================ 

-- Policy 15: Admins can view all audit logs
CREATE POLICY "Admins can manage all audit logs" ON audit_logs
  FOR SELECT
  USING (
    EXISTS (
        SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Policy 16: The system writes audit logs during users' session
CREATE POLICY "The system writes audit logs during users' session" ON audit_logs
  FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
  );


