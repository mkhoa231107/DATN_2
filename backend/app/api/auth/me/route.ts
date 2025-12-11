// app/api/auth/me/route.ts
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth';
import { 
  successResponse, 
  errorResponse,     
  handleApiError      
} from '@/lib/response'; 

export async function GET(req: NextRequest) {
  try {
    const currentUser = await authenticateRequest(req);
    
    const user = await prisma.user.findUnique({
      where: { id: currentUser.userId },
      include: {
        role: true,
        employee: {
          include: {
            department: true,
          },
        },
      },
    });
    
    if (!user) {
      return errorResponse('User not found', 404);
    }
    
    return successResponse({
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role.name,
      employee: user.employee,
    });
    
  } catch (error) {
    return handleApiError(error);
  }
}