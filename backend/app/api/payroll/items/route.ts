// app/api/payroll/items/route.ts
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest, checkRole } from '@/lib/auth';
import {
  successResponse,
  handleApiError,
  getPaginationParams,
  calculateMeta,
} from '@/lib/response';
import type { Prisma } from '@prisma/client';

export async function GET(req: NextRequest) {
  try {
    const currentUser = await authenticateRequest(req);
    const { searchParams } = new URL(req.url);
    const { page, limit, skip } = getPaginationParams(searchParams);

    // Dùng kiểu chính xác thay vì any
    const where: Prisma.PayrollItemWhereInput = {};

    // Lọc theo kỳ lương
    const payrollRunId = searchParams.get('payrollRunId');
    if (payrollRunId) {
      const id = parseInt(payrollRunId, 10);
      if (!isNaN(id)) {
        where.payrollRunId = id;
      }
    }

    // Lọc theo nhân viên
    const employeeId = searchParams.get('employeeId');
    if (employeeId) {
      const id = parseInt(employeeId, 10);
      if (!isNaN(id)) {
        where.employeeId = id;
      }
    } else if (!checkRole(currentUser, ['admin', 'manager'])) {
      // Nhân viên thường chỉ xem được bảng lương của mình
      where.employeeId = currentUser.employeeId;
    }

    const total = await prisma.payrollItem.count({ where });

    const items = await prisma.payrollItem.findMany({
      where,
      include: {
        employee: {
          select: {
            id: true,
            employeeCode: true,
            firstName: true,
            lastName: true,
            department: {
              select: {
                id: true,
                name: true,
                code: true,
              },
            },
          },
        },
        payrollRun: {
          select: {
            id: true,
            periodStart: true,
            periodEnd: true,
            status: true,
            runDate: true,
            totalAmount: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' } satisfies Prisma.PayrollItemOrderByWithRelationInput,
      skip,
      take: limit,
    });

    return successResponse(items, undefined, calculateMeta(total, page, limit));
  } catch (error) {
    return handleApiError(error);
  }
}