// app/api/contracts/route.ts
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createContractSchema } from '@/lib/validations';
import { authenticateRequest, checkRole } from '@/lib/auth';
import {
  successResponse,
  errorResponse,
  handleApiError,
  getPaginationParams,
  calculateMeta,
} from '@/lib/response';
import type { Prisma } from '@prisma/client'; // ← chỉ import type

// GET /api/contracts
export async function GET(req: NextRequest) {
  try {
    const currentUser = await authenticateRequest(req);
    const { searchParams } = new URL(req.url);
    const { page, limit, skip } = getPaginationParams(searchParams);

    // ← ĐÚNG KIỂU: EmployeeContractWhereInput (không phải AttendanceSummaryWhereInput)
    const where: Prisma.EmployeeContractWhereInput = {};

    const employeeId = searchParams.get('employeeId');
    if (employeeId) {
      where.employeeId = parseInt(employeeId, 10);
    } else if (!checkRole(currentUser, ['admin', 'manager'])) {
      // Nhân viên thường chỉ được xem hợp đồng của mình
      where.employeeId = currentUser.employeeId;
    }

    const status = searchParams.get('status');
    if (status) {
      where.status = status as string;
    }

    const total = await prisma.employeeContract.count({ where });

    const contracts = await prisma.employeeContract.findMany({
      where,
      include: {
        employee: {
          select: {
            id: true,
            employeeCode: true,
            firstName: true,
            lastName: true,
            department: {
              select: { id: true, name: true, code: true },
            },
          },
        },
      },
      orderBy: { startDate: 'desc' } satisfies Prisma.EmployeeContractOrderByWithRelationInput,
      skip,
      take: limit,
    });

    return successResponse(contracts, undefined, calculateMeta(total, page, limit));
  } catch (error) {
    return handleApiError(error);
  }
}

// POST /api/contracts
export async function POST(req: NextRequest) {
  try {
    const currentUser = await authenticateRequest(req);

    if (!checkRole(currentUser, ['admin', 'manager'])) {
      return errorResponse('Bạn không có quyền tạo hợp đồng', 403);
    }

    const body = await req.json();
    const validatedData = createContractSchema.parse(body);

    const contract = await prisma.employeeContract.create({
      data: {
        employeeId: validatedData.employeeId,
        contractType: validatedData.contractType,
        startDate: new Date(validatedData.startDate),
        endDate: validatedData.endDate ? new Date(validatedData.endDate) : null,
        baseSalary: validatedData.baseSalary,
        currency: validatedData.currency ?? 'VND',
        terms: validatedData.terms,
        status: validatedData.status ?? 'active',
      },
      include: {
        employee: {
          select: {
            id: true,
            employeeCode: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    // Log audit
    await prisma.auditLog.create({
      data: {
        userId: currentUser.userId,
        action: 'CREATE',
        entity: 'employee_contracts',
        entityId: contract.id,
        details: JSON.stringify(validatedData),
      },
    });

    return successResponse(contract, 'Tạo hợp đồng thành công');
  } catch (error) {
    return handleApiError(error);
  }
}