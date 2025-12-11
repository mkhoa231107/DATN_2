import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { loginSchema } from '@/lib/validations';
import { generateToken, verifyPassword } from '@/lib/auth';
import { successResponse, errorResponse, handleApiError } from '@/lib/response';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    
    // Validate – giờ chấp nhận email hoặc username
    const { email, username, password } = loginSchema.parse(body);

    // Tìm user theo email HOẶC username
    const user = await prisma.user.findFirst({
      where: {
        AND: [
          { isActive: true },
          {
            OR: [
              email ? { email: email.trim() } : {},
              username ? { username: username.trim() } : {},
            ].filter(Boolean),
          },
        ],
      },
      include: { role: true },
    });

    if (!user) {
      return errorResponse('Tài khoản không tồn tại hoặc mật khẩu sai', 401);
    }

    // Kiểm tra mật khẩu
    const isValidPassword = await verifyPassword(password, user.passwordHash);
    if (!isValidPassword) {
      return errorResponse('Tài khoản không tồn tại hoặc mật khẩu sai', 401);
    }

    // Tạo token
    const token = generateToken({
      userId: user.id,
      email: user.email,
      roleId: user.roleId,
      roleName: user.role.name,
      employeeId: user.employeeId || undefined,
    });

    // Ghi log
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'LOGIN',
        entity: 'users',
        entityId: user.id,
        ipAddress: req.headers.get('x-forwarded-for') || 'unknown',
        userAgent: req.headers.get('user-agent') || 'unknown',
      },
    });

    return successResponse({
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role.name,
        employeeId: user.employeeId,
      },
    }, 'Đăng nhập thành công');

  } catch (error) {
    return handleApiError(error);
  }
}