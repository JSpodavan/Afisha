export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api';

type ErrorResponse = { message?: string | string[] };

export async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
  token?: string,
): Promise<T> {
  const headers = new Headers(init.headers);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (init.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });
  const result = await response.json().catch(() => null) as (T & ErrorResponse) | null;
  if (!response.ok) {
    const details = result && typeof result === 'object' ? result.message : undefined;
    throw new Error(Array.isArray(details) ? details.join('. ') : details ?? 'Не удалось выполнить запрос');
  }
  return result as T;
}
