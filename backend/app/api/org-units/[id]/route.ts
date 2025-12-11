// app/api/org-units/[id]/route.ts
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { updateOrgUnitSchema } from '@/lib/validations';
import { authenticateRequest, checkRole } from '@/lib/auth';
import { successResponse, errorResponse, handleApiError } from '@/lib/response';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await authenticateRequest(req);
    const id = parseInt(params.id);
    
    const unit = await prisma.orgUnit.findUnique({
      where: { id },
      include: {
        parent: true,
        children: true,
        employees: {
          select: {
            id: true,
            employeeCode: true,
            firstName: true,
            lastName: true,
            position: true,
          },
        },
        jobs: {
          where: { status: 'open' },
        },
      },
    });
    
    if (!unit) {
      return errorResponse('Không tìm thấy đơn vị', 404);
    }
    
    return successResponse(unit);
    
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const currentUser = await authenticateRequest(req);
    
    if (!checkRole(currentUser, ['admin'])) {
      return errorResponse('Bạn không có quyền cập nhật đơn vị', 403);
    }
    
    const id = parseInt(params.id);
    const body = await req.json();
    const validatedData = updateOrgUnitSchema.parse(body);
    
    const unit = await prisma.orgUnit.update({
      where: { id },
      data: validatedData,
      include: {
        parent: true,
      },
    });
    
    return successResponse(unit, 'Cập nhật đơn vị thành công');
    
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const currentUser = await authenticateRequest(req);
    
    if (!checkRole(currentUser, ['admin'])) {
      return errorResponse('Bạn không có quyền xóa đơn vị', 403);
    }
    
    const id = parseInt(params.id);
    
    // Check if has children or employees
    const unit = await prisma.orgUnit.findUnique({
      where: { id },
      include: {
        children: true,
        employees: true,
      },
    });
    
    if (unit?.children.length || unit?.employees.length) {
      return errorResponse('Không thể xóa đơn vị có đơn vị con hoặc nhân viên', 400);
    }
    
    await prisma.orgUnit.delete({
      where: { id },
    });
    
    return successResponse(null, 'Xóa đơn vị thành công');
    
  } catch (error) {
    return handleApiError(error);
  }
}
