// app/api/payroll/runs/route.ts
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createPayrollRunSchema } from '@/lib/validations';
import { authenticateRequest, checkRole } from '@/lib/auth';
import {
  successResponse,
  errorResponse,
  handleApiError,
  getPaginationParams,
  calculateMeta,
} from '@/lib/response';
import type { Prisma } from '@prisma/client';

export async function GET(req: NextRequest) {
  try {
    const currentUser = await authenticateRequest(req);

    if (!checkRole(currentUser, ['admin', 'manager'])) {
      return errorResponse('Bạn không có quyền xem danh sách kỳ lương', 403);
    }

    const { searchParams } = new URL(req.url);
    const { page, limit, skip } = getPaginationParams(searchParams);

    // Dùng kiểu chính xác thay vì any
    const where: Prisma.PayrollRunWhereInput = {};

    const status = searchParams.get('status');
    if (status) {
      where.status = status as 'draft' | 'processing' | 'finalized' | 'cancelled';
    }

    const total = await prisma.payrollRun.count({ where });

    const runs = await prisma.payrollRun.findMany({
      where,
      select: {
        id: true,
        periodStart: true,
        periodEnd: true,
        runDate: true,
        status: true,
        totalAmount: true,
        notes: true,
        createdAt: true,
        updatedAt: true,
        // Đếm số nhân viên trong kỳ lương
        _count: {
          select: {
            items: true,
          },
        },
      },
      orderBy: { periodStart: 'desc' },
      skip,
      take: limit,
    });

    return successResponse(runs, undefined, calculateMeta(total, page, limit));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const currentUser = await authenticateRequest(req);

    if (!checkRole(currentUser, ['admin'])) {
      return errorResponse('Bạn không có quyền tạo kỳ lương', 403);
    }

    const body = await req.json();
    const validatedData = createPayrollRunSchema.parse(body);

    // Kiểm tra trùng kỳ lương (periodStart + periodEnd)
    const existing = await prisma.payrollRun.findFirst({
      where: {
        periodStart: new Date(validatedData.periodStart),
        periodEnd: new Date(validatedData.periodEnd),
      },
    });

    if (existing) {
      return errorResponse('Kỳ lương này đã tồn tại', 409);
    }

    // Tạo kỳ lương
    const run = await prisma.payrollRun.create({
      data: {
        periodStart: new Date(validatedData.periodStart),
        periodEnd: new Date(validatedData.periodEnd),
        runDate: validatedData.runDate ? new Date(validatedData.runDate) : new Date(),
        status: validatedData.status ?? 'draft',
        notes: validatedData.notes,
        totalAmount: 0, // Sẽ được cập nhật sau khi tính lương
      },
      select: {
        id: true,
        periodStart: true,
        periodEnd: true,
        runDate: true,
        status: true,
        totalAmount: true,
        notes: true,
        createdAt: true,
      },
    });

    // Ghi log audit
    await prisma.auditLog.create({
      data: {
        userId: currentUser.userId,
        action: 'CREATE',
        entity: 'payroll_runs',
        entityId: run.id,
        details: JSON.stringify({
          periodStart: run.periodStart,
          periodEnd: run.periodEnd,
          status: run.status,
        }),
      },
    });

    return successResponse(run, 'Tạo kỳ lương thành công');
  } catch (error) {
    return handleApiError(error);
  }
}