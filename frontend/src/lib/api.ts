// src/lib/api.ts
const API_URL = process.env.NEXT_PUBLIC_API_URL;

if (!API_URL) {
  throw new Error('Missing NEXT_PUBLIC_API_URL in .env.local');
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

export const api = {
  // GET request
  async get<T>(endpoint: string, token?: string): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
      method: 'GET',
      headers,
    });

    const json = (await response.json()) as ApiResponse<T>;

    if (!response.ok) {
      throw new Error(json.message || 'Lỗi server');
    }

    return json.data;
  },

  // POST request
  async post<T>(endpoint: string, body: unknown, token?: string): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });

    const json = (await response.json()) as ApiResponse<T>;

    if (!response.ok) {
      throw new Error(json.message || 'Lỗi server');
    }

    return json.data;
  },
};