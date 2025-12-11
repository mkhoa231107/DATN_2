// app/api/recruitment/jobs/route.ts
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createJobSchema } from '@/lib/validations';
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
    await authenticateRequest(req); // Cho phép tất cả người dùng xem tin tuyển dụng

    const { searchParams } = new URL(req.url);
    const { page, limit, skip } = getPaginationParams(searchParams);

    // Dùng kiểu chính xác thay vì any
    const where: Prisma.RecruitmentJobWhereInput = {};

    // Lọc theo trạng thái
    const status = searchParams.get('status');
    if (status) {
      where.status = status as 'open' | 'closed' | 'cancelled';
    }

    // Lọc theo đơn vị tổ chức
    const orgUnitId = searchParams.get('orgUnitId');
    if (orgUnitId) {
      const id = parseInt(orgUnitId, 10);
      if (!isNaN(id)) {
        where.orgUnitId = id;
      }
    }

    // Tìm kiếm theo tiêu đề hoặc mô tả (không dùng mode: 'insensitive' → SQL Server không hỗ trợ)
    const search = searchParams.get('search');
    if (search) {
      const lowerSearch = search.toLowerCase();
      where.OR = [
        { title: { contains: lowerSearch } },
        { description: { contains: lowerSearch } },
      ];
    }

    const total = await prisma.recruitmentJob.count({ where });

    const jobs = await prisma.recruitmentJob.findMany({
      where,
      include: {
        orgUnit: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
        _count: {
          select: {
            applicants: true,
          },
        },
      },
      orderBy: { openDate: 'desc' },
      skip,
      take: limit,
    });

    return successResponse(jobs, undefined, calculateMeta(total, page, limit));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const currentUser = await authenticateRequest(req);

    if (!checkRole(currentUser, ['admin', 'hr', 'manager'])) {
      return errorResponse('Bạn không có quyền tạo tin tuyển dụng', 403);
    }

    const body = await req.json();
    const validatedData = createJobSchema.parse(body);

    // Kiểm tra đơn vị tổ chức tồn tại
    if (validatedData.orgUnitId) {
      const orgUnit = await prisma.orgUnit.findUnique({
        where: { id: validatedData.orgUnitId },
      });
      if (!orgUnit) {
        return errorResponse('Đơn vị tổ chức không tồn tại', 400);
      }
    }

    const job = await prisma.recruitmentJob.create({
      data: {
        title: validatedData.title,
        description: validatedData.description,
        orgUnitId: validatedData.orgUnitId ?? null,
        status: validatedData.status ?? 'open',
        openDate: new Date(validatedData.openDate),
        closeDate: validatedData.closeDate ? new Date(validatedData.closeDate) : null,
        requirements: validatedData.requirements,
        benefits: validatedData.benefits,
        salary: validatedData.salary,
      },
      include: {
        orgUnit: {
          select: { id: true, name: true, code: true },
        },
        _count: {
          select: { applicants: true },
        },
      },
    });

    // Ghi log audit
    await prisma.auditLog.create({
      data: {
        userId: currentUser.userId,
        action: 'CREATE',
        entity: 'recruitment_jobs',
        entityId: job.id,
        details: JSON.stringify({
          title: job.title,
          orgUnit: job.orgUnit?.name,
          status: job.status,
        }),
      },
    });

    return successResponse(job, 'Tạo tin tuyển dụng thành công');
  } catch (error) {
    return handleApiError(error);
  }
}