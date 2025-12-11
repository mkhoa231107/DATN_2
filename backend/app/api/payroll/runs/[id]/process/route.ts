// app/api/payroll/runs/[id]/process/route.ts
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest, checkRole } from '@/lib/auth';
import { successResponse, errorResponse, handleApiError } from '@/lib/response';

// POST /api/payroll/runs/[id]/process - Auto-generate payroll items
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const currentUser = await authenticateRequest(req);
    
    if (!checkRole(currentUser, ['admin'])) {
      return errorResponse('Bạn không có quyền xử lý bảng lương', 403);
    }
    
    const id = parseInt(params.id);
    
    const run = await prisma.payrollRun.findUnique({
      where: { id },
    });
    
    if (!run) {
      return errorResponse('Không tìm thấy kỳ lương', 404);
    }
    
    if (run.status !== 'draft') {
      return errorResponse('Kỳ lương này đã được xử lý', 400);
    }
    
    // Get all active employees
    const employees = await prisma.employee.findMany({
      where: { status: 'active' },
      include: {
        contracts: {
          where: {
            status: 'active',
            startDate: { lte: run.periodEnd },
            OR: [
              { endDate: null },
              { endDate: { gte: run.periodStart } },
            ],
          },
          orderBy: { startDate: 'desc' },
          take: 1,
        },
        attendanceSummary: {
          where: {
            period: {
              gte: run.periodStart.toISOString().substring(0, 7),
              lte: run.periodEnd.toISOString().substring(0, 7),
            },
          },
        },
      },
    });
    
    const items = [];
    let totalAmount = 0;
    
    for (const employee of employees) {
      const contract = employee.contracts[0];
      if (!contract) continue;
      
      const baseSalary = Number(contract.baseSalary);
      
      // Calculate overtime pay (example: 1.5x hourly rate)
      const attendanceSummary = employee.attendanceSummary[0];
      const overtimeHours = attendanceSummary ? Number(attendanceSummary.overtimeHours) : 0;
      const hourlyRate = baseSalary / 160; // Assuming 160 hours/month
      const overtimePay = overtimeHours * hourlyRate * 1.5;
      
      const totalPay = baseSalary + overtimePay;
      totalAmount += totalPay;
      
      items.push({
        payrollRunId: id,
        employeeId: employee.id,
        baseSalary,
        overtimePay,
        deductions: 0,
        bonuses: 0,
        totalPay,
      });
    }
    
    // Create payroll items
    await prisma.payrollItem.createMany({
      data: items,
    });
    
    // Update payroll run
    const updated = await prisma.payrollRun.update({
      where: { id },
      data: {
        status: 'processing',
        totalAmount,
      },
      include: {
        items: {
          include: {
            employee: true,
          },
        },
      },
    });
    
    return successResponse(updated, `Đã tạo ${items.length} phiếu lương`);
    
  } catch (error) {
    return handleApiError(error);
  }
}