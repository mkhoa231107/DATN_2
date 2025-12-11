// app/api/attendance/check-in/route.ts
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth';
import { successResponse, errorResponse, handleApiError } from '@/lib/response';

// POST /api/attendance/check-in - Quick check-in for current user
export async function POST(req: NextRequest) {
  try {
    const currentUser = await authenticateRequest(req);
    
    if (!currentUser.employeeId) {
      return errorResponse('Bạn chưa được liên kết với hồ sơ nhân viên', 400);
    }
    
    const body = await req.json();
    const { location, eventType = 'normal' } = body;
    
    // Check if already checked in today
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const existingCheckIn = await prisma.attendanceEvent.findFirst({
      where: {
        employeeId: currentUser.employeeId,
        checkInTime: {
          gte: today,
        },
        checkOutTime: null,
      },
    });
    
    if (existingCheckIn) {
      return errorResponse('Bạn đã check-in hôm nay', 400);
    }
    
    const event = await prisma.attendanceEvent.create({
      data: {
        employeeId: currentUser.employeeId,
        checkInTime: new Date(),
        location,
        eventType,
      },
      include: {
        employee: true,
      },
    });
    
    return successResponse(event, 'Check-in thành công');
    
  } catch (error) {
    return handleApiError(error);
  }
}
