// app/api/employees/[id]/route.ts
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { updateEmployeeSchema } from '@/lib/validations';
import { authenticateRequest, checkRole } from '@/lib/auth';
import { successResponse, errorResponse, handleApiError } from '@/lib/response';

// GET /api/employees/[id] - Get single employee
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const currentUser = await authenticateRequest(req);
    const id = parseInt(params.id);
    
    // Check permission
    if (!checkRole(currentUser, ['admin', 'manager']) && currentUser.employeeId !== id) {
      return errorResponse('Bạn không có quyền xem thông tin này', 403);
    }
    
    const employee = await prisma.employee.findUnique({
      where: { id },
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
        contracts: {
          orderBy: { startDate: 'desc' },
          take: 5,
        },
        leaveRequests: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
    });
    
    if (!employee) {
      return errorResponse('Không tìm thấy nhân viên', 404);
    }
    
    return successResponse(employee);
    
  } catch (error) {
    return handleApiError(error);
  }
}

// PUT /api/employees/[id] - Update employee
export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const currentUser = await authenticateRequest(req);
    const id = parseInt(params.id);
    
    if (!checkRole(currentUser, ['admin', 'manager'])) {
      return errorResponse('Bạn không có quyền cập nhật nhân viên', 403);
    }
    
    const body = await req.json();
    const validatedData = updateEmployeeSchema.parse(body);
    
    // Get old data for history
    const oldEmployee = await prisma.employee.findUnique({
      where: { id },
    });
    
    if (!oldEmployee) {
      return errorResponse('Không tìm thấy nhân viên', 404);
    }
    
    // Update employee
    const employee = await prisma.employee.update({
      where: { id },
      data: {
        ...validatedData,
        hireDate: validatedData.hireDate ? new Date(validatedData.hireDate) : undefined,
        birthDate: validatedData.birthDate ? new Date(validatedData.birthDate) : undefined,
      },
      include: {
        department: true,
      },
    });
    
    // Log changes
    for (const [key, newValue] of Object.entries(validatedData)) {
      const oldValue = oldEmployee[key as keyof typeof oldEmployee];
      if (oldValue !== newValue) {
        await prisma.employeeHistory.create({
          data: {
            employeeId: id,
            fieldChanged: key,
            oldValue: String(oldValue),
            newValue: String(newValue),
            changedBy: currentUser.userId,
          },
        });
      }
    }
    
    // Log audit
    await prisma.auditLog.create({
      data: {
        userId: currentUser.userId,
        action: 'UPDATE',
        entity: 'employees',
        entityId: id,
        details: JSON.stringify(validatedData),
      },
    });
    
    return successResponse(employee, 'Cập nhật nhân viên thành công');
    
  } catch (error) {
    return handleApiError(error);
  }
}

// DELETE /api/employees/[id] - Delete (soft delete) employee
export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const currentUser = await authenticateRequest(req);
    const id = parseInt(params.id);
    
    if (!checkRole(currentUser, ['admin'])) {
      return errorResponse('Bạn không có quyền xóa nhân viên', 403);
    }
    
    // Soft delete
    const employee = await prisma.employee.update({
      where: { id },
      data: {
        status: 'terminated',
      },
    });
    
    // Log audit
    await prisma.auditLog.create({
      data: {
        userId: currentUser.userId,
        action: 'DELETE',
        entity: 'employees',
        entityId: id,
      },
    });
    
    return successResponse(employee, 'Xóa nhân viên thành công');
    
  } catch (error) {
    return handleApiError(error);
  }
}