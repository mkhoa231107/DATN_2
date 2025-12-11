// app/api/contracts/[id]/route.ts
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { updateContractSchema } from '@/lib/validations';
import { authenticateRequest, checkRole } from '@/lib/auth';
import { successResponse, errorResponse, handleApiError } from '@/lib/response';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const currentUser = await authenticateRequest(req);
    const id = parseInt(params.id);
    
    const contract = await prisma.employeeContract.findUnique({
      where: { id },
      include: {
        employee: {
          include: {
            department: true,
          },
        },
      },
    });
    
    if (!contract) {
      return errorResponse('Không tìm thấy hợp đồng', 404);
    }
    
    if (!checkRole(currentUser, ['admin', 'manager']) && 
        contract.employeeId !== currentUser.employeeId) {
      return errorResponse('Bạn không có quyền xem hợp đồng này', 403);
    }
    
    return successResponse(contract);
    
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
    
    if (!checkRole(currentUser, ['admin', 'manager'])) {
      return errorResponse('Bạn không có quyền cập nhật hợp đồng', 403);
    }
    
    const id = parseInt(params.id);
    const body = await req.json();
    const validatedData = updateContractSchema.parse(body);
    
    const contract = await prisma.employeeContract.update({
      where: { id },
      data: {
        ...validatedData,
        startDate: validatedData.startDate ? new Date(validatedData.startDate) : undefined,
        endDate: validatedData.endDate ? new Date(validatedData.endDate) : undefined,
      },
      include: {
        employee: true,
      },
    });
    
    return successResponse(contract, 'Cập nhật hợp đồng thành công');
    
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
      return errorResponse('Bạn không có quyền xóa hợp đồng', 403);
    }
    
    const id = parseInt(params.id);
    
    await prisma.employeeContract.delete({
      where: { id },
    });
    
    return successResponse(null, 'Xóa hợp đồng thành công');
    
  } catch (error) {
    return handleApiError(error);
  }
}
