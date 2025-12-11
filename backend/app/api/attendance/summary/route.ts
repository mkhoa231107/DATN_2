// app/api/attendance/summary/route.ts
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createAttendanceSummarySchema } from '@/lib/validations';
import { authenticateRequest, checkRole } from '@/lib/auth';
import {
  successResponse,
  errorResponse,
  handleApiError,
  getPaginationParams,
  calculateMeta,
} from '@/lib/response';

// ← Import kiểu Prisma (đây là cách tốt nhất)
import type { Prisma } from '@prisma/client';

export async function GET(req: NextRequest) {
  try {
    const currentUser = await authenticateRequest(req);
    const { searchParams } = new URL(req.url);
    const { page, limit, skip } = getPaginationParams(searchParams);

    // Thay any bằng kiểu chính xác của Prisma
    const where: Prisma.AttendanceSummaryWhereInput = {};

    const employeeId = searchParams.get('employeeId');
    if (employeeId) {
      where.employeeId = parseInt(employeeId, 10);
    } else if (!checkRole(currentUser, ['admin', 'manager'])) {
      // Nhân viên thường chỉ xem được dữ liệu của mình
      where.employeeId = currentUser.employeeId;
    }

    const period = searchParams.get('period');
    if (period) {
      where.period = period;
    }

    const total = await prisma.attendanceSummary.count({ where });

    const summaries = await prisma.attendanceSummary.findMany({
      where,
      include: {
        employee: {
          select: {
            id: true,
            employeeCode: true,
            firstName: true,
            lastName: true,
            department: {
              select: { id: true, name: true, code: true },
            },
          },
        },
      },
      orderBy: { period: 'desc' } satisfies Prisma.AttendanceSummaryOrderByWithRelationInput,
      skip,
      take: limit,
    });

    return successResponse(summaries, undefined, calculateMeta(total, page, limit));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const currentUser = await authenticateRequest(req);

    if (!checkRole(currentUser, ['admin', 'manager'])) {
      return errorResponse('Bạn không có quyền tạo tóm tắt chấm công', 403);
    }

    const body = await req.json();
    const validatedData = createAttendanceSummarySchema.parse(body);

    // upsert – dùng unique composite key employeeId_period
    const summary = await prisma.attendanceSummary.upsert({
      where: {
        employeeId_period: {
          employeeId: validatedData.employeeId,
          period: validatedData.period,
        },
      },
      create: validatedData,
      update: validatedData,
      include: {
        employee: {
          select: {
            id: true,
            employeeCode: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    return successResponse(summary, 'Cập nhật tóm tắt chấm công thành công');
  } catch (error) {
    return handleApiError(error);
  }
}