// lib/auth.ts
import jwt, { type SignOptions } from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { NextRequest } from 'next/server';

// ==================== CẤU HÌNH JWT ====================
const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-phai-doi-ngay';

const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d'; // ví dụ: 15m, 2h, 7d, 30d

// Hàm chuyển đổi chuỗi kiểu "7d", "2h", "30m"... thành số giây (number)
function parseExpiresInToSeconds(value: string): number {
  const num = parseInt(value, 10);
  if (isNaN(num)) return 604800; // mặc định 7 ngày

  const unit = value.toLowerCase().replace(num.toString(), '').trim();

  const units: Record<string, number> = {
    s: 1,
    m: 60,
    h: 3600,
    d: 86400,
    w: 604800,
  };

  return num * (units[unit] || 86400); // nếu không có unit hoặc sai → tính theo ngày
}

// Giá trị expiresIn dạng number (giây) – TypeScript hoàn toàn hài lòng
const EXPIRES_IN_SECONDS = parseExpiresInToSeconds(JWT_EXPIRES_IN);

// ==================== INTERFACE ====================
export interface JwtPayload {
  userId: number;
  email: string;
  roleId: number;
  roleName: string;
  employeeId?: number;
}

// ==================== CÁC HÀM HỖ TRỢ ====================
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12); // 12 là mức khuyến nghị hiện nay
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function generateToken(payload: JwtPayload): string {
  const options: SignOptions = {
    expiresIn: EXPIRES_IN_SECONDS, // number → không lỗi gì nữa
    algorithm: 'HS256',             // rõ ràng, an toàn
  };

  return jwt.sign(payload, JWT_SECRET, options);
}

export function verifyToken(token: string): JwtPayload {
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    return decoded as JwtPayload;
  } catch (error) {
    throw new Error('Token không hợp lệ hoặc đã hết hạn');
  }
}

export function extractTokenFromRequest(req: NextRequest): string | null {
  const authHeader = req.headers.get('authorization');

  if (authHeader?.startsWith('Bearer ')) {
    return authHeader.substring(7); // bỏ "Bearer "
  }

  return null;
}

export async function authenticateRequest(req: NextRequest): Promise<JwtPayload> {
  const token = extractTokenFromRequest(req);

  if (!token) {
    throw new Error('Không tìm thấy token xác thực');
  }

  return verifyToken(token);
}

export function checkRole(user: JwtPayload, allowedRoles: string[]): boolean {
  return allowedRoles.includes(user.roleName);
}

// Xuất ra để dùng ở middleware hoặc API route
export const auth = {
  hashPassword,
  verifyPassword,
  generateToken,
  verifyToken,
  extractTokenFromRequest,
  authenticateRequest,
  checkRole,
};

export default auth;