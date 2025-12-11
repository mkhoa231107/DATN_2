// app/api/leave-requests/route.ts
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createLeaveRequestSchema } from '@/lib/validations';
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
    const { searchParams } = new URL(req.url);
    const { page, limit, skip } = getPaginationParams(searchParams);

    // Dùng kiểu chính xác thay vì any
    const where: Prisma.LeaveRequestWhereInput = {};

    // Lọc theo nhân viên
    const employeeId = searchParams.get('employeeId');
    if (employeeId) {
      where.employeeId = parseInt(employeeId, 10);
    } else if (!checkRole(currentUser, ['admin', 'manager'])) {
      where.employeeId = currentUser.employeeId;
    }

    // Lọc theo trạng thái
    const status = searchParams.get('status');
    if (status) {
      where.status = status as 'pending' | 'approved' | 'rejected';
    }

    // Lọc theo loại nghỉ phép
    const leaveType = searchParams.get('leaveType');
    if (leaveType) {
      where.leaveType = leaveType;
    }

    // Lọc theo khoảng thời gian
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    if (startDate || endDate) {
      where.startDate = {};
      if (startDate) where.startDate.gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        where.startDate.lte = end;
      }
    }

    const total = await prisma.leaveRequest.count({ where });

    const requests = await prisma.leaveRequest.findMany({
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
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    });

    return successResponse(requests, undefined, calculateMeta(total, page, limit));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const currentUser = await authenticateRequest(req);
    const body = await req.json();
    const validatedData = createLeaveRequestSchema.parse(body);

    // Kiểm tra quyền: chỉ được tạo cho chính mình (trừ admin/manager)
    if (
      !checkRole(currentUser, ['admin', 'manager']) &&
      validatedData.employeeId !== currentUser.employeeId
    ) {
      return errorResponse('Bạn chỉ có thể tạo đơn nghỉ phép cho chính mình', 403);
    }

    const startDate = new Date(validatedData.startDate);
    const endDate = new Date(validatedData.endDate);

    // Kiểm tra ngày hợp lệ
    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      return errorResponse('Ngày không hợp lệ', 400);
    }
    if (endDate < startDate) {
      return errorResponse('Ngày kết thúc phải sau ngày bắt đầu', 400);
    }

    // Kiểm tra trùng lặp (overlap)
    const overlapping = await prisma.leaveRequest.findFirst({
      where: {
        employeeId: validatedData.employeeId,
        status: { in: ['pending', 'approved'] },
        OR: [
          // Trường hợp 1: đơn mới nằm trong đơn cũ
          { startDate: { lte: endDate }, endDate: { gte: startDate } },
          // Trường hợp 2: đơn cũ nằm trong đơn mới
          { startDate: { gte: startDate }, endDate: { lte: endDate } },
        ],
      },
    });

    if (overlapping) {
      return errorResponse(
        'Nhân viên này đã có đơn nghỉ phép trong khoảng thời gian đã chọn',
        409
      );
    }

    const leaveRequest = await prisma.leaveRequest.create({
      data: {
        employeeId: validatedData.employeeId,
        leaveType: validatedData.leaveType,
        startDate,
        endDate,
        days: validatedData.days,
        reason: validatedData.reason,
        status: 'pending',
      },
      include: {
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeCode: true,
          },
        },
      },
    });

    // Gửi thông báo cho tất cả manager/admin
    const managers = await prisma.user.findMany({
      where: {
        role: { name: { in: ['admin', 'manager'] } },
        isActive: true,
      },
      select: { id: true },
    });

    if (managers.length > 0) {
      await prisma.notification.createMany({
        data: managers.map((manager) => ({
          userId: manager.id,
          type: 'info',
          title: 'Đơn nghỉ phép mới',
          message: `${leaveRequest.employee.firstName} ${leaveRequest.employee.lastName} (${leaveRequest.employee.employeeCode}) đã gửi đơn nghỉ phép`,
          link: `/leave-requests/${leaveRequest.id}`,
        })),
      });
    }

    return successResponse(leaveRequest, 'Tạo đơn nghỉ phép thành công');
  } catch (error) {
    return handleApiError(error);
  }
}