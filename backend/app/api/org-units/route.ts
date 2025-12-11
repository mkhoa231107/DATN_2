// app/api/org-units/route.ts
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createOrgUnitSchema } from '@/lib/validations';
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
    await authenticateRequest(req); // Chỉ cần xác thực, không cần role ở đây
    const { searchParams } = new URL(req.url);
    const { page, limit, skip } = getPaginationParams(searchParams);

    // Dùng kiểu chính xác thay vì any
    const where: Prisma.OrgUnitWhereInput = {};

    // Lọc theo trạng thái hoạt động
    const isActive = searchParams.get('isActive');
    if (isActive !== null) {
      where.isActive = isActive === 'true';
    }

    // Lọc theo parentId (cấp cha)
    const parentId = searchParams.get('parentId');
    if (parentId === 'null') {
      where.parentId = null; // Các đơn vị gốc (root)
    } else if (parentId !== null && parentId !== '') {
      const id = parseInt(parentId, 10);
      if (!isNaN(id)) {
        where.parentId = id;
      }
    }

    // Lọc theo từ khóa tìm kiếm (tên hoặc mã)
    const search = searchParams.get('search');
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { code: { contains: search } },
      ];
    }

    const total = await prisma.orgUnit.count({ where });

    const units = await prisma.orgUnit.findMany({
      where,
      include: {
        parent: {
          select: { id: true, name: true, code: true },
        },
        children: {
          select: { id: true, name: true, code: true },
        },
        _count: {
          select: {
            employees: true,
            jobs: true,
          },
        },
      },
      orderBy: { name: 'asc' },
      skip,
      take: limit,
    });

    return successResponse(units, undefined, calculateMeta(total, page, limit));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const currentUser = await authenticateRequest(req);

    if (!checkRole(currentUser, ['admin'])) {
      return errorResponse('Bạn không có quyền tạo đơn vị tổ chức', 403);
    }

    const body = await req.json();
    const validatedData = createOrgUnitSchema.parse(body);

    // Kiểm tra mã code đã tồn tại chưa
    const existing = await prisma.orgUnit.findUnique({
      where: { code: validatedData.code },
    });

    if (existing) {
      return errorResponse('Mã đơn vị đã tồn tại', 409);
    }

    // Kiểm tra parentId hợp lệ (nếu có)
    if (validatedData.parentId !== null && validatedData.parentId !== undefined) {
      const parent = await prisma.orgUnit.findUnique({
        where: { id: validatedData.parentId },
      });
      if (!parent) {
        return errorResponse('Đơn vị cha không tồn tại', 400);
      }
    }

    const unit = await prisma.orgUnit.create({
      data: {
        name: validatedData.name,
        code: validatedData.code,
        parentId: validatedData.parentId ?? null,
        description: validatedData.description,
        isActive: validatedData.isActive ?? true,
      },
      include: {
        parent: {
          select: { id: true, name: true, code: true },
        },
        children: true,
        _count: {
          select: { employees: true, jobs: true },
        },
      },
    });

    // Ghi log audit
    await prisma.auditLog.create({
      data: {
        userId: currentUser.userId,
        action: 'CREATE',
        entity: 'org_units',
        entityId: unit.id,
        details: JSON.stringify(validatedData),
      },
    });

    return successResponse(unit, 'Tạo đơn vị tổ chức thành công');
  } catch (error) {
    return handleApiError(error);
  }
}