// app/api/recruitment/applicants/route.ts
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createApplicantSchema } from '@/lib/validations';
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

    if (!checkRole(currentUser, ['admin', 'manager', 'hr'])) {
      return errorResponse('Bạn không có quyền xem danh sách ứng viên', 403);
    }

    const { searchParams } = new URL(req.url);
    const { page, limit, skip } = getPaginationParams(searchParams);

    // Dùng kiểu chính xác thay vì any
    const where: Prisma.ApplicantWhereInput = {};

    // Lọc theo job
    const jobId = searchParams.get('jobId');
    if (jobId) {
      const id = parseInt(jobId, 10);
      if (!isNaN(id)) where.jobId = id;
    }

    // Lọc theo trạng thái
    const status = searchParams.get('status');
    if (status) {
      where.status = status as 'applied' | 'reviewing' | 'interview' | 'rejected' | 'hired';
    }

    // Tìm kiếm không phân biệt hoa/thường (SQL Server không hỗ trợ mode: 'insensitive')
    const search = searchParams.get('search');
    if (search) {
      const lowerSearch = search.toLowerCase();
      where.OR = [
        { fullName: { contains: lowerSearch } },
        { email: { contains: lowerSearch } },
        { phone: { contains: lowerSearch } },
      ];
    }

    const total = await prisma.applicant.count({ where });

    const applicants = await prisma.applicant.findMany({
      where,
      include: {
        job: {
          select: {
            id: true,
            title: true,
            orgUnit: {
              select: {
                id: true,
                name: true,
                code: true,
              },
            },
          },
        },
      },
      orderBy: { appliedAt: 'desc' },
      skip,
      take: limit,
    });

    return successResponse(applicants, undefined, calculateMeta(total, page, limit));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const validatedData = createApplicantSchema.parse(body);

    // Kiểm tra jobId có tồn tại không
    if (validatedData.jobId) {
      const job = await prisma.recruitmentJob.findUnique({
        where: { id: validatedData.jobId },
      });
      if (!job || job.status !== 'open') {
        return errorResponse('Vị trí tuyển dụng không tồn tại hoặc đã đóng', 400);
      }
    }

    // Kiểm tra email đã nộp đơn cho vị trí này chưa
    if (validatedData.email && validatedData.jobId) {
      const existing = await prisma.applicant.findFirst({
        where: {
          email: validatedData.email,
          jobId: validatedData.jobId,
        },
      });
      if (existing) {
        return errorResponse('Bạn đã nộp đơn cho vị trí này rồi', 409);
      }
    }

    const applicant = await prisma.applicant.create({
      data: {
        jobId: validatedData.jobId ?? null,
        fullName: validatedData.fullName,
        email: validatedData.email,
        phone: validatedData.phone,
        resumeUrl: validatedData.resumeUrl,
        notes: validatedData.notes,
        status: 'applied',
        appliedAt: new Date(),
      },
      include: {
        job: {
          select: {
            id: true,
            title: true,
            orgUnit: { select: { name: true } },
          },
        },
      },
    });

    // Gửi thông báo cho HR và manager
    const hrUsers = await prisma.user.findMany({
      where: {
        role: { name: { in: ['admin', 'hr', 'manager'] } },
        isActive: true,
      },
      select: { id: true },
    });

    if (hrUsers.length > 0) {
      await prisma.notification.createMany({
        data: hrUsers.map((user) => ({
          userId: user.id,
          type: 'info',
          title: 'Ứng viên mới',
          message: `${applicant.fullName} vừa nộp đơn cho vị trí "${applicant.job?.title || 'Không xác định'}"`,
          link: `/recruitment/applicants/${applicant.id}`,
        })),
      });
    }

    return successResponse(applicant, 'Nộp đơn thành công! Chúng tôi sẽ liên hệ sớm.');
  } catch (error) {
    return handleApiError(error);
  }
}