// app/api/attendance/check-out/route.ts
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth';
import { successResponse, errorResponse, handleApiError } from '@/lib/response';

// POST /api/attendance/check-out - Quick check-out for current user
export async function POST(req: NextRequest) {
  try {
    const currentUser = await authenticateRequest(req);
    
    if (!currentUser.employeeId) {
      return errorResponse('Bạn chưa được liên kết với hồ sơ nhân viên', 400);
    }
    
    // Find today's check-in without check-out
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const checkInEvent = await prisma.attendanceEvent.findFirst({
      where: {
        employeeId: currentUser.employeeId,
        checkInTime: {
          gte: today,
        },
        checkOutTime: null,
      },
      orderBy: {
        checkInTime: 'desc',
      },
    });
    
    if (!checkInEvent) {
      return errorResponse('Không tìm thấy check-in hôm nay', 400);
    }
    
    const event = await prisma.attendanceEvent.update({
      where: { id: checkInEvent.id },
      data: {
        checkOutTime: new Date(),
      },
      include: {
        employee: true,
      },
    });
    
    return successResponse(event, 'Check-out thành công');
    
  } catch (error) {
    return handleApiError(error);
  }
}