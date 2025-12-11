// lib/types.ts
import { Prisma } from '@prisma/client';

// Export Prisma Where types for type-safe filtering
export type EmployeeWhereInput = Prisma.EmployeeWhereInput;
export type ContractWhereInput = Prisma.EmployeeContractWhereInput;
export type OrgUnitWhereInput = Prisma.OrgUnitWhereInput;
export type AttendanceEventWhereInput = Prisma.AttendanceEventWhereInput;
export type AttendanceSummaryWhereInput = Prisma.AttendanceSummaryWhereInput;
export type LeaveRequestWhereInput = Prisma.LeaveRequestWhereInput;
export type PayrollRunWhereInput = Prisma.PayrollRunWhereInput;
export type PayrollItemWhereInput = Prisma.PayrollItemWhereInput;
export type RecruitmentJobWhereInput = Prisma.RecruitmentJobWhereInput;
export type ApplicantWhereInput = Prisma.ApplicantWhereInput;
export type DocumentWhereInput = Prisma.DocumentWhereInput;
export type NotificationWhereInput = Prisma.NotificationWhereInput;
export type AuditLogWhereInput = Prisma.AuditLogWhereInput;