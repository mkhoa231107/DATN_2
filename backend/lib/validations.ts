// lib/validations.ts
import { z } from 'zod';

// Auth schemas
export const loginSchema = z.object({
  email: z
    .string()
    .email('Email không hợp lệ')
    .optional()
    .or(z.literal('')), // cho phép để trống
  username: z
    .string()
    .min(3, 'Username phải có ít nhất 3 ký tự')
    .optional()
    .or(z.literal('')),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu'),
}).refine((data) => {
  // Phải có ít nhất 1 trong 2: email hoặc username
  const hasEmail = data.email && data.email.trim() !== '';
  const hasUsername = data.username && data.username.trim() !== '';
  return hasEmail || hasUsername;
}, {
  message: 'Bạn phải nhập email hoặc username',
  path: ['email'],
});

export const registerSchema = z.object({
  username: z.string().min(3, 'Username phải có ít nhất 3 ký tự'),
  email: z.string().email('Email không hợp lệ'),
  password: z.string().min(6, 'Mật khẩu phải có ít nhất 6 ký tự'),
  roleId: z.number().int().positive(),
  employeeId: z.number().int().positive().optional(),
});

// Employee schemas
export const createEmployeeSchema = z.object({
  employeeCode: z.string().min(1, 'Mã nhân viên là bắt buộc'),
  firstName: z.string().min(1, 'Họ là bắt buộc'),
  lastName: z.string().min(1, 'Tên là bắt buộc'),
  email: z.string().email('Email không hợp lệ').optional().nullable(),
  phone: z.string().optional().nullable(),
  position: z.string().optional().nullable(),
  departmentId: z.number().int().positive().optional().nullable(),
  hireDate: z.string().or(z.date()),
  status: z.enum(['active', 'inactive', 'terminated']).default('active'),
  birthDate: z.string().or(z.date()).optional().nullable(),
  gender: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
});

export const updateEmployeeSchema = createEmployeeSchema.partial();

// Contract schemas
export const createContractSchema = z.object({
  employeeId: z.number().int().positive(),
  contractType: z.string().min(1, 'Loại hợp đồng là bắt buộc'),
  startDate: z.string().or(z.date()),
  endDate: z.string().or(z.date()).optional().nullable(),
  baseSalary: z.number().positive('Lương cơ bản phải lớn hơn 0'),
  currency: z.string().default('VND'),
  terms: z.string().optional().nullable(),
  status: z.enum(['active', 'expired', 'terminated']).default('active'),
});

export const updateContractSchema = createContractSchema.partial();

// Org Unit schemas
export const createOrgUnitSchema = z.object({
  name: z.string().min(1, 'Tên đơn vị là bắt buộc'),
  code: z.string().min(1, 'Mã đơn vị là bắt buộc'),
  parentId: z.number().int().positive().optional().nullable(),
  description: z.string().optional().nullable(),
  isActive: z.boolean().default(true),
});

export const updateOrgUnitSchema = createOrgUnitSchema.partial();

// Recruitment schemas
export const createJobSchema = z.object({
  title: z.string().min(1, 'Tiêu đề công việc là bắt buộc'),
  description: z.string().optional().nullable(),
  orgUnitId: z.number().int().positive().optional().nullable(),
  status: z.enum(['open', 'closed', 'filled', 'cancelled']).default('open'),
  openDate: z.string().or(z.date()),
  closeDate: z.string().or(z.date()).optional().nullable(),
  requirements: z.string().optional().nullable(),
  benefits: z.string().optional().nullable(),
  salary: z.string().optional().nullable(),
});

export const updateJobSchema = createJobSchema.partial();

export const createApplicantSchema = z.object({
  jobId: z.number().int().positive().optional().nullable(),
  fullName: z.string().min(1, 'Họ tên là bắt buộc'),
  email: z.string().email('Email không hợp lệ'),
  phone: z.string().min(1, 'Số điện thoại là bắt buộc'),
  resumeUrl: z.string().url('URL không hợp lệ').optional().nullable(),
  status: z.enum(['applied', 'screening', 'interviewed', 'offered', 'rejected', 'hired']).default('applied'),
  notes: z.string().optional().nullable(),
});

export const updateApplicantSchema = createApplicantSchema.partial();

// Attendance schemas
export const createAttendanceEventSchema = z.object({
  employeeId: z.number().int().positive(),
  checkInTime: z.string().or(z.date()).optional().nullable(),
  checkOutTime: z.string().or(z.date()).optional().nullable(),
  location: z.string().optional().nullable(),
  eventType: z.string().default('normal'),
  notes: z.string().optional().nullable(),
});

export const updateAttendanceEventSchema = createAttendanceEventSchema.partial();

export const createAttendanceSummarySchema = z.object({
  employeeId: z.number().int().positive(),
  period: z.string().regex(/^\d{4}-\d{2}$/, 'Period phải có định dạng YYYY-MM'),
  totalHours: z.number().nonnegative().default(0),
  overtimeHours: z.number().nonnegative().default(0),
  lateMinutes: z.number().int().nonnegative().default(0),
  workingDays: z.number().int().nonnegative().default(0),
  absentDays: z.number().int().nonnegative().default(0),
});

export const updateAttendanceSummarySchema = createAttendanceSummarySchema.partial();

// Leave Request schemas
export const createLeaveRequestSchema = z.object({
  employeeId: z.number().int().positive(),
  leaveType: z.string().min(1, 'Loại nghỉ phép là bắt buộc'),
  startDate: z.string().or(z.date()),
  endDate: z.string().or(z.date()),
  days: z.number().positive('Số ngày phải lớn hơn 0'),
  reason: z.string().optional().nullable(),
  status: z.enum(['pending', 'approved', 'rejected', 'cancelled']).default('pending'),
  approverId: z.number().int().positive().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export const updateLeaveRequestSchema = createLeaveRequestSchema.partial();

// Payroll schemas
export const createPayrollRunSchema = z.object({
  periodStart: z.string().or(z.date()),
  periodEnd: z.string().or(z.date()),
  runDate: z.string().or(z.date()),
  status: z.enum(['draft', 'processing', 'completed', 'cancelled']).default('draft'),
  notes: z.string().optional().nullable(),
});

export const updatePayrollRunSchema = createPayrollRunSchema.partial();

export const createPayrollItemSchema = z.object({
  payrollRunId: z.number().int().positive(),
  employeeId: z.number().int().positive(),
  baseSalary: z.number().nonnegative(),
  overtimePay: z.number().nonnegative().default(0),
  deductions: z.number().nonnegative().default(0),
  bonuses: z.number().nonnegative().default(0),
  totalPay: z.number().nonnegative(),
  notes: z.string().optional().nullable(),
});

export const updatePayrollItemSchema = createPayrollItemSchema.partial();

// Document schemas
export const createDocumentSchema = z.object({
  employeeId: z.number().int().positive().optional().nullable(),
  docType: z.string().min(1, 'Loại tài liệu là bắt buộc'),
  title: z.string().min(1, 'Tiêu đề là bắt buộc'),
  fileUrl: z.string().url('URL không hợp lệ'),
  fileSize: z.number().int().positive().optional().nullable(),
  mimeType: z.string().optional().nullable(),
  description: z.string().optional().nullable(),
});

export const updateDocumentSchema = createDocumentSchema.partial();

// Notification schemas
export const createNotificationSchema = z.object({
  userId: z.number().int().positive().optional().nullable(),
  type: z.string().min(1, 'Loại thông báo là bắt buộc'),
  title: z.string().min(1, 'Tiêu đề là bắt buộc'),
  message: z.string().min(1, 'Nội dung là bắt buộc'),
  link: z.string().optional().nullable(),
});

// App Setting schemas
export const createAppSettingSchema = z.object({
  key: z.string().min(1, 'Key là bắt buộc'),
  value: z.string().min(1, 'Value là bắt buộc'),
  category: z.string().optional().nullable(),
  isPublic: z.boolean().default(false),
});