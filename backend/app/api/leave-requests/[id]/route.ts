// app/api/leave-requests/[id]/route.ts
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { updateLeaveRequestSchema } from '@/lib/validations';
import { authenticateRequest, checkRole } from '@/lib/auth';
import { successResponse, errorResponse, handleApiError } from '@/lib/response';

// GET /api/leave-requests/[id]
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const currentUser = await authenticateRequest(req);
    const id = parseInt(params.id);
    
    const leaveRequest = await prisma.leaveRequest.findUnique({
      where: { id },
      include: {
        employee: {
          include: {
            department: true,
          },
        },
      },
    });
    
    if (!leaveRequest) {
      return errorResponse('Không tìm thấy đơn nghỉ phép', 404);
    }
    
    // Check permission
    if (!checkRole(currentUser, ['admin', 'manager']) && 
        leaveRequest.employeeId !== currentUser.employeeId) {
      return errorResponse('Bạn không có quyền xem đơn này', 403);
    }
    
    return successResponse(leaveRequest);
    
  } catch (error) {
    return handleApiError(error);
  }
}

// PUT /api/leave-requests/[id]
export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const currentUser = await authenticateRequest(req);
    const id = parseInt(params.id);
    const body = await req.json();
    const validatedData = updateLeaveRequestSchema.parse(body);
    
    const existing = await prisma.leaveRequest.findUnique({
      where: { id },
    });
    
    if (!existing) {
      return errorResponse('Không tìm thấy đơn nghỉ phép', 404);
    }
    
    // Check permission
    if (!checkRole(currentUser, ['admin', 'manager']) && 
        existing.employeeId !== currentUser.employeeId) {
      return errorResponse('Bạn không có quyền cập nhật đơn này', 403);
    }
    
    // Employee can only update pending requests
    if (!checkRole(currentUser, ['admin', 'manager']) && existing.status !== 'pending') {
      return errorResponse('Chỉ có thể cập nhật đơn đang chờ duyệt', 400);
    }
    
    const leaveRequest = await prisma.leaveRequest.update({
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
    
    return successResponse(leaveRequest, 'Cập nhật đơn nghỉ phép thành công');
    
  } catch (error) {
    return handleApiError(error);
  }
}

// DELETE /api/leave-requests/[id]
export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const currentUser = await authenticateRequest(req);
    const id = parseInt(params.id);
    
    const existing = await prisma.leaveRequest.findUnique({
      where: { id },
    });
    
    if (!existing) {
      return errorResponse('Không tìm thấy đơn nghỉ phép', 404);
    }
    
    // Check permission
    if (!checkRole(currentUser, ['admin']) && existing.employeeId !== currentUser.employeeId) {
      return errorResponse('Bạn không có quyền xóa đơn này', 403);
    }
    
    // Can only delete pending requests
    if (existing.status !== 'pending') {
      return errorResponse('Chỉ có thể xóa đơn đang chờ duyệt', 400);
    }
    
    await prisma.leaveRequest.delete({
      where: { id },
    });
    
    return successResponse(null, 'Xóa đơn nghỉ phép thành công');
    
  } catch (error) {
    return handleApiError(error);
  }
}

