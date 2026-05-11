const BASE_URL = import.meta.env.VITE_API_URL || 'https://novice-lync.onrender.com/api';

export const api = {
  get: async <T = any>(url: string, config?: { params?: Record<string, any> }): Promise<T> => {
    let finalUrl = url;
    if (config?.params) {
      const searchParams = new URLSearchParams();
      Object.entries(config.params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== "") {
          searchParams.append(key, String(value));
        }
      });
      const queryString = searchParams.toString();
      if (queryString) {
        finalUrl += (finalUrl.includes("?") ? "&" : "?") + queryString;
      }
    }
    return request<T>(finalUrl, { method: 'GET' });
  },
  post: async <T = any>(url: string, body: any): Promise<T> => request<T>(url, { method: 'POST', body: JSON.stringify(body) }),
  patch: async <T = any>(url: string, body: any): Promise<T> => request<T>(url, { method: 'PATCH', body: JSON.stringify(body) }),
  put: async <T = any>(url: string, body: any): Promise<T> => request<T>(url, { method: 'PUT', body: JSON.stringify(body) }),
  delete: async <T = any>(url: string, body?: any): Promise<T> => request<T>(url, { method: 'DELETE', ...(body ? { body: JSON.stringify(body) } : {}) }),
  raw: {
    get: async (url: string): Promise<{ status: number, data: any }> => {
      const token = localStorage.getItem('token');
      const response = await fetch(`${BASE_URL}${url}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      const data = response.status === 204 ? {} : await response.json().catch(() => ({}));
      return { status: response.status, data };
    }
  }
};

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('token');
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${BASE_URL}${url}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    if (response.status === 401) {
      localStorage.removeItem('token');
      // Avoid infinite redirect loops if already on auth page
      if (!window.location.pathname.includes('/auth')) {
        window.location.href = '/auth?sessionExpired=true';
      }
    }
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error || `HTTP Error ${response.status}`);
  }

  if (response.status === 204) {
    return {} as T;
  }

  return response.json();
}
