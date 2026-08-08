const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('accessToken');
}

export function setAccessToken(token: string) {
  if (typeof window === 'undefined') return;
  localStorage.setItem('accessToken', token);
}

export function clearAuth() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('accessToken');
  localStorage.removeItem('user');
}

export function getUser(): any | null {
  if (typeof window === 'undefined') return null;
  const user = localStorage.getItem('user');
  if (!user) return null;
  try {
    return JSON.parse(user);
  } catch {
    return null;
  }
}

export function setUser(user: any) {
  if (typeof window === 'undefined') return;
  localStorage.setItem('user', JSON.stringify(user));
}

async function request(path: string, options: RequestInit = {}) {
  const token = getAccessToken();
  const headers = new Headers(options.headers || {});
  
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${BACKEND_URL}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json();

  if (!response.ok) {
    // If token is invalid or expired, clear auth
    if (response.status === 401) {
      clearAuth();
    }
    throw new Error(data.message || 'Something went wrong');
  }

  return data;
}

export async function apiGet(path: string) {
  return request(path, { method: 'GET' });
}

export async function apiPost(path: string, body: any) {
  return request(path, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function apiPatch(path: string, body: any) {
  return request(path, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}

export async function apiPut(path: string, body: any) {
  return request(path, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
}

export async function apiDelete(path: string) {
  return request(path, { method: 'DELETE' });
}
