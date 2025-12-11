// app/api/employees/route.ts
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createEmployeeSchema } from '@/lib/validations';
import { authenticateRequest, checkRole } from '@/lib/auth';
import { 
  successResponse, 
  errorResponse, 
  handleApiError,
  getPaginationParams,
  calculateMeta 
} from '@/lib/response';
import { EmployeeWhereInput } from '@/lib/types';

// GET /api/employees - List employees with pagination and filtering
export async function GET(req: NextRequest) {
  try {
    const currentUser = await authenticateRequest(req);
    const { searchParams } = new URL(req.url);
    const { page, limit, skip } = getPaginationParams(searchParams);
    
    // Build filters with proper typing
    const where: EmployeeWhereInput = {};
    
    const status = searchParams.get('status');
    if (status) where.status = status;
    
    const departmentId = searchParams.get('departmentId');
    if (departmentId) where.departmentId = parseInt(departmentId);
    
    const search = searchParams.get('search');
    if (search) {
      const searchLower = search.toLowerCase();
      where.OR = [
        { firstName: { contains: searchLower } },
        { lastName: { contains: searchLower } },
        { employeeCode: { contains: searchLower } },
        { email: { contains: searchLower } },
      ];
    }
    
    // If regular employee, only show their own data
    if (!checkRole(currentUser, ['admin', 'manager'])) {
      where.id = currentUser.employeeId;
    }
    
    // Get total count
    const total = await prisma.employee.count({ where });
    
    // Get data
    const employees = await prisma.employee.findMany({
      where,
      include: {
        department: true,
        user: {
          select: {
            id: true,
            username: true,
            email: true,
            role: true,
          },
        },
      },
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
    });
    
    return successResponse(
      employees,
      undefined,
      calculateMeta(total, page, limit)
    );
    
  } catch (error) {
    return handleApiError(error);
  }
}

// POST /api/employees - Create employee
export async function POST(req: NextRequest) {
  try {
    const currentUser = await authenticateRequest(req);
    
    if (!checkRole(currentUser, ['admin', 'manager'])) {
      return errorResponse('Bạn không có quyền tạo nhân viên', 403);
    }
    
    const body = await req.json();
    const validatedData = createEmployeeSchema.parse(body);
    
    // Check if employee code exists
    const existing = await prisma.employee.findUnique({
      where: { employeeCode: validatedData.employeeCode },
    });
    
    if (existing) {
      return errorResponse('Mã nhân viên đã tồn tại', 409);
    }
    
    // Create employee
    const employee = await prisma.employee.create({
      data: {
        ...validatedData,
        hireDate: new Date(validatedData.hireDate),
        birthDate: validatedData.birthDate ? new Date(validatedData.birthDate) : null,
      },
      include: {
        department: true,
      },
    });
    
    // Log audit
    await prisma.auditLog.create({
      data: {
        userId: currentUser.userId,
        action: 'CREATE',
        entity: 'employees',
        entityId: employee.id,
        details: JSON.stringify(validatedData),
      },
    });
    
    return successResponse(employee, 'Tạo nhân viên thành công');
    
  } catch (error) {
    return handleApiError(error);
  }
} 