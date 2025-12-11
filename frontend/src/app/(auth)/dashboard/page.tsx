// app/auth/dashboard/page.tsx
'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useRouter } from 'next/navigation';

// Định nghĩa kiểu User chính xác (dựa vào backend của bạn)
interface Employee {
  id: number;
  firstName: string;
  lastName: string;
  email?: string | null;
  phone?: string | null;
  position?: string | null;
  department?: {
    name: string;
  } | null;
}

interface User {
  id: number;
  username: string;
  email: string;
  role: string;
  employee?: Employee | null;
}

export default function DashboardPage() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
      return;
    }

    api
      .get<User>('/api/auth/me', token)
      .then((data) => setUser(data))
      .catch(() => {
        localStorage.removeItem('token');
        router.push('/login');
      })
      .finally(() => setLoading(false));
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    router.push('/login');
  };

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center min-vh-100">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Đang tải...</span>
        </div>
      </div>
    );
  }

  return (
    <>
      <nav className="navbar navbar-expand-lg navbar-dark bg-primary shadow-sm">
        <div className="container-fluid">
          <a className="navbar-brand fw-bold" href="#">FPT HRM</a>
          <div className="d-flex align-items-center text-white gap-3">
            <span>Xin chào, <strong>{user?.username}</strong></span>
            <button onClick={handleLogout} className="btn btn-outline-light btn-sm">
              Đăng xuất
            </button>
          </div>
        </div>
      </nav>

      <div className="container py-5">
        <div className="text-center mb-5">
          <h1 className="display-5 fw-bold text-primary">Chào mừng đến với FPT</h1>
          <p className="lead text-muted">Tập đoàn công nghệ thông tin hàng đầu Việt Nam</p>
        </div>

        <div className="row g-4">
          <div className="col-md-4">
            <div className="card h-100 shadow border-0 text-center">
              <div className="card-body">
                <h2 className="text-primary fw-bold">50,000+</h2>
                <p className="text-muted">Nhân viên toàn cầu</p>
              </div>
            </div>
          </div>
          <div className="col-md-4">
            <div className="card h-100 shadow border-0 text-center">
              <div className="card-body">
                <h2 className="text-primary fw-bold">1988</h2>
                <p className="text-muted">Năm thành lập</p>
              </div>
            </div>
          </div>
          <div className="col-md-4">
            <div className="card h-100 shadow border-0 text-center">
              <div className="card-body">
                <h2 className="text-primary fw-bold">Top 1</h2>
                <p className="text-muted">Công ty CNTT Việt Nam</p>
              </div>
            </div>
          </div>
        </div>

        <div className="text-center mt-5">
          <p className="text-muted small">© 2025 FPT Corporation. All rights reserved.</p>
        </div>
      </div>
    </>
  );
}