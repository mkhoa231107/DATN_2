"use client"

import type React from "react"
import { useState } from "react"
import { api } from "@/lib/api"
import { useRouter } from "next/navigation"
import Link from "next/link"

interface RegisterData {
  username: string
  email: string
  password: string
  roleId: number
}

export default function RegisterPage() {
  const [formData, setFormData] = useState<RegisterData>({
    username: "",
    email: "",
    password: "",
    roleId: 2,
  })
  const [error, setError] = useState<string>("")
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    try {
      await api.post("/api/auth/register", formData)
      setSuccess(true)
      setTimeout(() => {
        router.push("/auth/login")
      }, 2000)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Đăng ký thất bại")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="bg-gradient-auth d-flex align-items-center justify-content-center p-4">
      {/* Background decorative elements */}
      <div
        className="position-absolute top-0 end-0"
        style={{
          width: "384px",
          height: "384px",
          background: "#dbeafe",
          borderRadius: "50%",
          filter: "blur(64px)",
          opacity: 0.3,
          zIndex: -1,
        }}
      />
      <div
        className="position-absolute bottom-0 start-0"
        style={{
          width: "384px",
          height: "384px",
          background: "#f0f9ff",
          borderRadius: "50%",
          filter: "blur(64px)",
          opacity: 0.2,
          zIndex: -1,
        }}
      />

      <div style={{ width: "100%", maxWidth: "448px" }}>
        {/* Header */}
        <div className="text-center mb-5">
          <div
            className="d-inline-flex align-items-center justify-content-center mb-3 hover"
            style={{
              width: "56px",
              height: "56px",
              backgroundColor: "#dbeafe",
              borderRadius: "1rem",
              cursor: "pointer",
              transition: "background-color 0.3s ease",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#bfdbfe")}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "#dbeafe")}
          >
            <span style={{ fontSize: "24px", fontWeight: "bold", color: "#2563eb" }}>F</span>
          </div>
          <h1 className="h3 fw-bold mb-2" style={{ color: "#1a202c" }}>
            Tạo Tài Khoản
          </h1>
          <p className="text-muted fs-6">Tham gia hệ thống FPT HRM</p>
        </div>

        {/* Card */}
        <div className="card border-0 card-shadow" style={{ borderRadius: "1rem" }}>
          <div className="card-body p-5">
            {/* Success Alert */}
            {success && (
              <div className="alert-success d-flex gap-3 mb-4 animate-slide-in" role="alert">
                <div
                  className="d-flex align-items-center justify-content-center flex-shrink-0"
                  style={{
                    width: "20px",
                    height: "20px",
                    backgroundColor: "#dcfce7",
                    borderRadius: "50%",
                    marginTop: "2px",
                  }}
                >
                  <span style={{ color: "#166534", fontWeight: "bold", fontSize: "12px" }}>✓</span>
                </div>
                <div className="flex-grow-1">
                  <p className="m-0 fw-medium" style={{ fontSize: "14px" }}>
                    Đăng ký thành công! Đang chuyển hướng...
                  </p>
                </div>
              </div>
            )}

            {/* Error Alert */}
            {error && !success && (
              <div className="alert-error d-flex gap-3 mb-4 animate-slide-in" role="alert">
                <div
                  className="d-inline-flex align-items-center justify-content-center flex-shrink-0"
                  style={{
                    width: "20px",
                    height: "20px",
                    backgroundColor: "#fee2e2",
                    borderRadius: "50%",
                    marginTop: "2px",
                  }}
                >
                  <span style={{ color: "#dc2626", fontWeight: "bold", fontSize: "12px" }}>!</span>
                </div>
                <div className="flex-grow-1">
                  <p className="m-0 fw-medium" style={{ fontSize: "14px" }}>
                    {error}
                  </p>
                </div>
                <button
                  onClick={() => setError("")}
                  className="btn-close"
                  style={{ color: "#f87171" }}
                  aria-label="Close"
                />
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit}>
              {/* Username Field */}
              <div className="mb-4">
                <label htmlFor="username" className="form-label fw-semibold">
                  Username
                </label>
                <input
                  type="text"
                  id="username"
                  className="form-control form-control-auth"
                  placeholder="username"
                  required
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  disabled={loading || success}
                />
              </div>

              {/* Email Field */}
              <div className="mb-4">
                <label htmlFor="email" className="form-label fw-semibold">
                  Email
                </label>
                <input
                  type="email"
                  id="email"
                  className="form-control form-control-auth"
                  placeholder="your@email.com"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  disabled={loading || success}
                />
              </div>

              {/* Password Field */}
              <div className="mb-4">
                <label htmlFor="password" className="form-label fw-semibold">
                  Mật khẩu
                </label>
                <input
                  type="password"
                  id="password"
                  className="form-control form-control-auth"
                  placeholder="••••••••"
                  required
                  minLength={6}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  disabled={loading || success}
                />
                <small className="d-block text-muted mt-2">Tối thiểu 6 ký tự</small>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading || success}
                className="btn btn-primary-auth w-100 mb-4 d-flex align-items-center justify-content-center gap-2"
              >
                {loading ? (
                  <>
                    <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                    <span>Đang tạo tài khoản...</span>
                  </>
                ) : success ? (
                  <>
                    <svg
                      className="h-5 w-5"
                      width="20"
                      height="20"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span>Đăng ký thành công!</span>
                  </>
                ) : (
                  "Đăng Ký"
                )}
              </button>
            </form>

            {/* Divider */}
            <div className="d-flex align-items-center gap-3 mb-4">
              <hr className="flex-grow-1 m-0" />
              <small className="text-muted">hoặc</small>
              <hr className="flex-grow-1 m-0" />
            </div>

            {/* Login Link */}
            <p className="text-center text-muted fs-6 m-0">
              Đã có tài khoản?{" "}
              <Link href="/login" className="text-decoration-none" style={{ color: "#2563eb", fontWeight: 600 }}>
                Đăng nhập
              </Link>
            </p>
          </div>
        </div>

        {/* Footer */}
        <p className="text-center text-muted fs-6 mt-4">© 2025 FPT Corporation. Bảo mật | Chính sách</p>
      </div>
    </div>
  )
}
