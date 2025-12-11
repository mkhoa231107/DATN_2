// app/api/leave-requests/[id]/approve/route.ts
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest, checkRole } from '@/lib/auth';
import { successResponse, errorResponse, handleApiError } from '@/lib/response';

// POST /api/leave-requests/[id]/approve
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const currentUser = await authenticateRequest(req);
    
    if (!checkRole(currentUser, ['admin', 'manager'])) {
      return errorResponse('Bạn không có quyền duyệt đơn nghỉ phép', 403);
    }
    
    const id = parseInt(params.id);
    const body = await req.json();
    const { notes } = body;
    
    const leaveRequest = await prisma.leaveRequest.findUnique({
      where: { id },
      include: {
        employee: {
          include: {
            user: true,  
          },
        },
      },
    });
    
    if (!leaveRequest) {
      return errorResponse('Không tìm thấy đơn nghỉ phép', 404);
    }
    
    if (leaveRequest.status !== 'pending') {
      return errorResponse('Đơn này đã được xử lý', 400);
    }
    
    const updated = await prisma.leaveRequest.update({
      where: { id },
      data: {
        status: 'approved',
        approverId: currentUser.userId,
        approvedAt: new Date(),
        notes,
      },
      include: { employee: true },
    });
    
    // Notify employee
    if (leaveRequest.employee.user?.id) {
      await prisma.notification.create({
        data: {
          userId: leaveRequest.employee.user.id,
          type: 'success',
          title: 'Đơn nghỉ phép được duyệt',
          message: `Đơn nghỉ phép của bạn từ ${leaveRequest.startDate.toLocaleDateString()} đã được duyệt`,
          link: `/leave-requests/${id}`,
        },
      });
    }
    
    return successResponse(updated, 'Duyệt đơn nghỉ phép thành công');
    
  } catch (error) {
    return handleApiError(error);
  }
}
