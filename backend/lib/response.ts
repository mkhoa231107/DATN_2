// lib/response.ts
import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
  };
}

export function successResponse<T>(
  data: T, 
  message?: string, 
  meta?: ApiResponse['meta']
): NextResponse<ApiResponse<T>> {
  return NextResponse.json({
    success: true,
    data,
    message,
    meta,
  });
}

export function errorResponse(
  error: string, 
  status = 400
): NextResponse<ApiResponse> {
  return NextResponse.json(
    {
      success: false,
      error,
    },
    { status }
  );
}

export function handleApiError(error: unknown): NextResponse<ApiResponse> {
  console.error('API Error:', error);
  
  if (error instanceof Error) {
    // Authentication errors
    if (error.message.includes('token') || error.message.includes('authentication')) {
      return errorResponse(error.message, 401);
    }
    
    // Authorization errors
    if (error.message.includes('permission') || error.message.includes('authorized')) {
      return errorResponse(error.message, 403);
    }
    
    // Zod validation errors
    if (error.name === 'ZodError') {
      return errorResponse('Dữ liệu không hợp lệ', 400);
    }
    
    return errorResponse(error.message, 400);
  }
  
  // Prisma errors
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      return errorResponse('Dữ liệu đã tồn tại', 409);
    }
    
    if (error.code === 'P2003') {
      return errorResponse('Không thể xóa do có dữ liệu liên quan', 409);
    }
    
    if (error.code === 'P2025') {
      return errorResponse('Không tìm thấy dữ liệu', 404);
    }
    
    return errorResponse('Database error: ' + error.message, 400);
  }
  
  return errorResponse('Internal server error', 500);
}

export interface PaginationParams {
  page: number;
  limit: number;
  skip: number;
}

export function getPaginationParams(searchParams: URLSearchParams): PaginationParams {
  const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
  const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '10')));
  const skip = (page - 1) * limit;
  
  return { page, limit, skip };
}

export function calculateMeta(total: number, page: number, limit: number) {
  return {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  };
}