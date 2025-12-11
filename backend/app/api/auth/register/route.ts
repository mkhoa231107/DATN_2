// app/api/auth/register/route.ts
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { registerSchema } from '@/lib/validations';
import { hashPassword } from '@/lib/auth';
import { successResponse, errorResponse, handleApiError } from '@/lib/response';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const validatedData = registerSchema.parse(body);
    
    // Check if user exists
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { email: validatedData.email },
          { username: validatedData.username },
        ],
      },
    });
    
    if (existingUser) {
      return errorResponse('Email hoặc username đã tồn tại', 409);
    }
    
    // Hash password
    const passwordHash = await hashPassword(validatedData.password);
    
    // Create user
    const user = await prisma.user.create({
      data: {
        username: validatedData.username,
        email: validatedData.email,
        passwordHash,
        roleId: validatedData.roleId,
        employeeId: validatedData.employeeId,
      },
      include: { role: true },
    });
    
    return successResponse({
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role.name,
    }, 'Đăng ký thành công', undefined);
    
  } catch (error) {
    return handleApiError(error);
  }
}

