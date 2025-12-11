-- Simplified HRM schema for graduation project (SQL Server)
-- Minimal core tables for MVP

SET NOCOUNT ON;

-- USERS + ROLES (simple RBAC)
CREATE TABLE dbo.roles (
  role_id INT IDENTITY(1,1) PRIMARY KEY,
  name NVARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE dbo.users (
  user_id INT IDENTITY(1,1) PRIMARY KEY,
  username NVARCHAR(100) NOT NULL UNIQUE,
  password_hash NVARCHAR(500) NOT NULL, -- store bcrypt/argon2 hash
  employee_id BIGINT NULL, -- optional link to employee
  role_id INT NOT NULL,
  created_at DATETIME2(3) NOT NULL DEFAULT SYSUTCDATETIME(),
  CONSTRAINT FK_users_role FOREIGN KEY (role_id) REFERENCES dbo.roles(role_id)
);

-- EMPLOYEES
CREATE TABLE dbo.employees (
  employee_id BIGINT IDENTITY(1,1) PRIMARY KEY,
  employee_code NVARCHAR(50) NOT NULL UNIQUE,
  first_name NVARCHAR(100) NOT NULL,
  last_name NVARCHAR(100) NOT NULL,
  personal_email NVARCHAR(255) NULL,
  mobile_phone NVARCHAR(50) NULL,
  start_date DATE NOT NULL,
  end_date DATE NULL,
  status NVARCHAR(20) NOT NULL DEFAULT 'active',
  created_at DATETIME2(3) NOT NULL DEFAULT SYSUTCDATETIME()
);
CREATE INDEX IX_employees_code ON dbo.employees(employee_code);

-- CONTRACTS (salary)
CREATE TABLE dbo.employee_contracts (
  contract_id BIGINT IDENTITY(1,1) PRIMARY KEY,
  employee_id BIGINT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NULL,
  salary_base DECIMAL(18,2) NOT NULL DEFAULT 0,
  currency NVARCHAR(10) NOT NULL DEFAULT 'VND',
  CONSTRAINT FK_contract_employee FOREIGN KEY (employee_id) REFERENCES dbo.employees(employee_id)
);

-- ORG UNITS (simple)
CREATE TABLE dbo.org_units (
  org_id INT IDENTITY(1,1) PRIMARY KEY,
  name NVARCHAR(200) NOT NULL,
  code NVARCHAR(50) NOT NULL UNIQUE
);

-- RECRUITMENT (simple)
CREATE TABLE dbo.recruitment_jobs (
  job_id INT IDENTITY(1,1) PRIMARY KEY,
  title NVARCHAR(200) NOT NULL,
  org_id INT NULL,
  status NVARCHAR(20) NOT NULL DEFAULT 'open',
  posted_at DATETIME2(3) NULL,
  CONSTRAINT FK_job_org FOREIGN KEY (org_id) REFERENCES dbo.org_units(org_id)
);

CREATE TABLE dbo.applicants (
  applicant_id INT IDENTITY(1,1) PRIMARY KEY,
  job_id INT NULL,
  full_name NVARCHAR(200) NOT NULL,
  email NVARCHAR(255) NULL,
  phone NVARCHAR(50) NULL,
  status NVARCHAR(50) NOT NULL DEFAULT 'applied',
  created_at DATETIME2(3) NOT NULL DEFAULT SYSUTCDATETIME(),
  CONSTRAINT FK_applicant_job FOREIGN KEY (job_id) REFERENCES dbo.recruitment_jobs(job_id)
);

-- ATTENDANCE (raw events)
CREATE TABLE dbo.attendance_events (
  event_id BIGINT IDENTITY(1,1) PRIMARY KEY,
  employee_id BIGINT NULL,
  punch_time DATETIME2(3) NOT NULL,
  punch_type NVARCHAR(20) NULL,
  imported_from NVARCHAR(200) NULL,
  created_at DATETIME2(3) NOT NULL DEFAULT SYSUTCDATETIME(),
  CONSTRAINT FK_att_event_employee FOREIGN KEY (employee_id) REFERENCES dbo.employees(employee_id)
);
CREATE INDEX IX_att_events_emp_time ON dbo.attendance_events(employee_id, punch_time);

-- ATTENDANCE SUMMARY (per day)
CREATE TABLE dbo.attendance_summary (
  summary_id BIGINT IDENTITY(1,1) PRIMARY KEY,
  employee_id BIGINT NOT NULL,
  work_date DATE NOT NULL,
  work_hours DECIMAL(6,2) NOT NULL DEFAULT 0,
  ot_hours DECIMAL(6,2) NOT NULL DEFAULT 0,
  CONSTRAINT UQ_att_summary_emp_date UNIQUE (employee_id, work_date),
  CONSTRAINT FK_att_summary_emp FOREIGN KEY (employee_id) REFERENCES dbo.employees(employee_id)
);

-- LEAVE REQUESTS
CREATE TABLE dbo.leave_requests (
  leave_id BIGINT IDENTITY(1,1) PRIMARY KEY,
  employee_id BIGINT NOT NULL,
  leave_type NVARCHAR(50) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  days DECIMAL(6,2) NOT NULL,
  status NVARCHAR(20) NOT NULL DEFAULT 'pending',
  approver_id BIGINT NULL,
  created_at DATETIME2(3) NOT NULL DEFAULT SYSUTCDATETIME(),
  CONSTRAINT FK_leave_emp FOREIGN KEY (employee_id) REFERENCES dbo.employees(employee_id)
);
CREATE INDEX IX_leave_employee_status ON dbo.leave_requests(employee_id, status);

-- PAYROLL (runs + items)
CREATE TABLE dbo.payroll_runs (
  payroll_id BIGINT IDENTITY(1,1) PRIMARY KEY,
  period_from DATE NOT NULL,
  period_to DATE NOT NULL,
  status NVARCHAR(20) NOT NULL DEFAULT 'draft',
  created_at DATETIME2(3) NOT NULL DEFAULT SYSUTCDATETIME()
);

CREATE TABLE dbo.payroll_items (
  item_id BIGINT IDENTITY(1,1) PRIMARY KEY,
  payroll_id BIGINT NOT NULL,
  employee_id BIGINT NOT NULL,
  code NVARCHAR(50) NOT NULL, -- e.g. BASE, OT, DEDUCTION
  amount DECIMAL(18,2) NOT NULL,
  CONSTRAINT FK_payroll_items_run FOREIGN KEY (payroll_id) REFERENCES dbo.payroll_runs(payroll_id),
  CONSTRAINT FK_payroll_items_emp FOREIGN KEY (employee_id) REFERENCES dbo.employees(employee_id)
);

-- DOCUMENTS (store links)
CREATE TABLE dbo.documents (
  doc_id BIGINT IDENTITY(1,1) PRIMARY KEY,
  employee_id BIGINT NULL,
  doc_type NVARCHAR(100) NULL,
  storage_url NVARCHAR(MAX) NULL,
  created_at DATETIME2(3) NOT NULL DEFAULT SYSUTCDATETIME(),
  CONSTRAINT FK_documents_emp FOREIGN KEY (employee_id) REFERENCES dbo.employees(employee_id)
);

-- AUDIT LOG
CREATE TABLE dbo.audit_log (
  audit_id BIGINT IDENTITY(1,1) PRIMARY KEY,
  entity NVARCHAR(200) NOT NULL,
  entity_id BIGINT NULL,
  action NVARCHAR(100) NOT NULL,
  performed_by INT NULL,
  created_at DATETIME2(3) NOT NULL DEFAULT SYSUTCDATETIME()
);

-- Seed basic roles
INSERT INTO dbo.roles (name) VALUES ('admin'), ('hr'), ('manager'), ('employee');

-- 1) employee_history: lưu lịch sử thay đổi quan trọng
CREATE TABLE dbo.employee_history (
  history_id BIGINT IDENTITY(1,1) PRIMARY KEY,
  employee_id BIGINT NOT NULL,
  change_type NVARCHAR(100) NOT NULL, -- promotion/transfer/salary_change/profile_update
  old_value NVARCHAR(MAX) NULL,
  new_value NVARCHAR(MAX) NULL,
  reason NVARCHAR(MAX) NULL,
  changed_by INT NULL, -- FK to users.user_id (optional)
  changed_at DATETIME2(3) NOT NULL DEFAULT SYSUTCDATETIME(),
  CONSTRAINT FK_history_employee FOREIGN KEY (employee_id) REFERENCES dbo.employees(employee_id)
);
CREATE INDEX IX_employee_history_emp_time ON dbo.employee_history(employee_id, changed_at);

-- 2) notifications: in-app notifications
CREATE TABLE dbo.notifications (
  notification_id BIGINT IDENTITY(1,1) PRIMARY KEY,
  user_id INT NULL,            -- recipient user (nullable for broadcast)
  employee_id BIGINT NULL,     -- optional related employee
  title NVARCHAR(255) NOT NULL,
  body NVARCHAR(MAX) NULL,
  url NVARCHAR(1000) NULL,     -- link to UI (e.g., /payroll/123)
  is_read BIT NOT NULL DEFAULT 0,
  created_at DATETIME2(3) NOT NULL DEFAULT SYSUTCDATETIME()
);
CREATE INDEX IX_notifications_user_unread ON dbo.notifications(user_id, is_read);

-- 3) exports_log: log export actions (CSV/PDF)
CREATE TABLE dbo.exports_log (
  export_id BIGINT IDENTITY(1,1) PRIMARY KEY,
  export_type NVARCHAR(100) NOT NULL, -- employees, payroll, attendance
  requested_by INT NULL,
  params NVARCHAR(MAX) NULL, -- JSON of params/filter
  file_url NVARCHAR(MAX) NULL,
  status NVARCHAR(50) NOT NULL DEFAULT 'pending', -- pending/ready/failed
  created_at DATETIME2(3) NOT NULL DEFAULT SYSUTCDATETIME(),
  completed_at DATETIME2(3) NULL
);
CREATE INDEX IX_exports_log_type_status ON dbo.exports_log(export_type, status);

-- 4) soft-delete flags (employees, documents)
ALTER TABLE dbo.employees ADD is_deleted BIT NOT NULL DEFAULT 0, deleted_at DATETIME2(3) NULL;
ALTER TABLE dbo.documents ADD is_deleted BIT NOT NULL DEFAULT 0, deleted_at DATETIME2(3) NULL;

-- 5) settings: small key-value for site settings (e.g., payroll dry-run defaults)
CREATE TABLE dbo.app_settings (
  setting_key NVARCHAR(200) PRIMARY KEY,
  setting_value NVARCHAR(MAX) NULL,
  updated_at DATETIME2(3) NOT NULL DEFAULT SYSUTCDATETIME()
);

-- 6) seed a sample setting
MERGE dbo.app_settings AS target
USING (SELECT 'payroll.default_dry_run' AS setting_key, '1' AS setting_value) AS src
  ON (target.setting_key = src.setting_key)
WHEN MATCHED THEN
  UPDATE SET setting_value = src.setting_value, updated_at = SYSUTCDATETIME()
WHEN NOT MATCHED THEN
  INSERT (setting_key, setting_value, updated_at) VALUES (src.setting_key, src.setting_value, SYSUTCDATETIME());

-- Transaction end
PRINT 'Migration add_features completed.';