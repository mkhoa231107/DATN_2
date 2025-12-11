// app/api/attendance/events/route.ts
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { Prisma } from '@prisma/client';
import { createAttendanceEventSchema } from '@/lib/validations';
import { authenticateRequest, checkRole } from '@/lib/auth';
import { 
  successResponse, 
  errorResponse, 
  handleApiError,
  getPaginationParams,
  calculateMeta 
} from '@/lib/response';

// GET /api/attendance/events - List attendance events
export async function GET(req: NextRequest) {
  try {
    const currentUser = await authenticateRequest(req);
    const { searchParams } = new URL(req.url);
    const { page, limit, skip } = getPaginationParams(searchParams);
    
    const where: Prisma.AttendanceEventWhereInput = {};
    
    // Filter by employee
    const employeeId = searchParams.get('employeeId');
    if (employeeId) {
      where.employeeId = parseInt(employeeId);
    } else if (!checkRole(currentUser, ['admin', 'manager'])) {
      // Regular employees can only see their own attendance
      where.employeeId = currentUser.employeeId;
    }
    
    // Filter by date range
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    if (startDate || endDate) {
      where.checkInTime = {};
      if (startDate) where.checkInTime.gte = new Date(startDate);
      if (endDate) where.checkInTime.lte = new Date(endDate);
    }
    
    const total = await prisma.attendanceEvent.count({ where });
    
    const events = await prisma.attendanceEvent.findMany({
      where,
      include: {
        employee: {
          select: {
            id: true,
            employeeCode: true,
            firstName: true,
            lastName: true,
            department: true,
          },
        },
      },
      skip,
      take: limit,
      orderBy: { checkInTime: 'desc' },
    });
    
    return successResponse(events, undefined, calculateMeta(total, page, limit));
    
  } catch (error) {
    return handleApiError(error);
  }
}

// POST /api/attendance/events - Create attendance event (check-in/check-out)
export async function POST(req: NextRequest) {
  try {
    const currentUser = await authenticateRequest(req);
    const body = await req.json();
    const validatedData = createAttendanceEventSchema.parse(body);
    
    // Check permission
    if (!checkRole(currentUser, ['admin', 'manager']) && 
        validatedData.employeeId !== currentUser.employeeId) {
      return errorResponse('Bạn không có quyền chấm công cho nhân viên khác', 403);
    }
    
    const event = await prisma.attendanceEvent.create({
      data: {
        ...validatedData,
        checkInTime: validatedData.checkInTime ? new Date(validatedData.checkInTime) : null,
        checkOutTime: validatedData.checkOutTime ? new Date(validatedData.checkOutTime) : null,
      },
      include: {
        employee: true,
      },
    });
    
    return successResponse(event, 'Chấm công thành công');
    
  } catch (error) {
    return handleApiError(error);
  }
}
