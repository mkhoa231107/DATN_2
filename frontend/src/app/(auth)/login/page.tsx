"use client"

import type React from "react"
import { useState } from "react"
import { api } from "@/lib/api"
import { useRouter } from "next/navigation"
import Link from "next/link"

export default function LoginPage() {
  const [formData, setFormData] = useState({
    identifier: "", // Can be either email or username
    password: "",
  })
  const [error, setError] = useState<string>("")
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    try {
      const isEmail = formData.identifier.includes("@")
      const payload: { password: string; email?: string; username?: string } = {
        password: formData.password,
      }

      if (isEmail) {
        payload.email = formData.identifier.trim()
      } else {
        payload.username = formData.identifier.trim()
      }

      const result = await api.post<{ token: string }>("/api/auth/login", payload)

      localStorage.setItem("token", result.token)
      router.push("/dashboard")
    } catch (err) {
      const message = err instanceof Error ? err.message : "Đăng nhập thất bại"
      setError(message)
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
            FPT HRM
          </h1>
          <p className="text-muted fs-6">Hệ thống quản lý nhân sự nội bộ FPT</p>
        </div>

        {/* Card */}
        <div className="card border-0 card-shadow" style={{ borderRadius: "1rem" }}>
          <div className="card-body p-5">
            {/* Error Alert */}
            {error && (
              <div className="alert-error d-flex gap-3 mb-4 animate-slide-in" role="alert">
                <div
                  className="d-flex align-items-center justify-content-center flex-shrink-0"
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
              <div className="mb-4">
                <label htmlFor="identifier" className="form-label fw-semibold">
                  Email hoặc Username
                </label>
                <input
                  type="text"
                  id="identifier"
                  className="form-control form-control-auth"
                  placeholder="your@email.com hoặc username"
                  value={formData.identifier}
                  onChange={(e) => setFormData({ ...formData, identifier: e.target.value })}
                  disabled={loading}
                  required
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
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  disabled={loading}
                />
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary-auth w-100 mb-4 d-flex align-items-center justify-content-center gap-2"
              >
                {loading ? (
                  <>
                    <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                    <span>Đang đăng nhập...</span>
                  </>
                ) : (
                  "Đăng Nhập"
                )}
              </button>
            </form>

            {/* Divider */}
            <div className="d-flex align-items-center gap-3 mb-4">
              <hr className="flex-grow-1 m-0" />
              <small className="text-muted">hoặc</small>
              <hr className="flex-grow-1 m-0" />
            </div>

            {/* Register Link */}
            <p className="text-center text-muted fs-6 m-0">
              Chưa có tài khoản?{" "}
              <Link
                href="/register"
                className="text-decoration-none"
                style={{ color: "#2563eb", fontWeight: 600 }}
              >
                Đăng ký ngay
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
