// app/page.tsx
import Link from 'next/link';

export default function HomePage() {
  return (
    <div className="min-vh-100 d-flex flex-column align-items-center justify-content-center bg-light">
      <div className="text-center mt-5 pt-5">
        <h1 className="display-3 fw-bold text-primary mb-3">FPT HRM</h1>
        <p className="lead text-muted mb-5">Hệ thống quản lý nhân sự nội bộ</p>
        <Link
          href="/login"
          className="btn btn-primary btn-lg px-5 shadow"
          style={{ backgroundColor: '#4DA8FF', border: 'none' }}
        >
          Đăng Nhập Ngay
        </Link>
      </div>
      <footer className="mt-auto py-4 text-muted small">
        © 2025 FPT Corporation. All rights reserved.
      </footer>
    </div>
  );
}