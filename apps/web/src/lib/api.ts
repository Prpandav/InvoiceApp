import axios from 'axios';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'https://invoiceapp-backend-fmhf.onrender.com/api/v1';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor to inject JWT token on every request
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token =
      localStorage.getItem('invoice_app_token') || sessionStorage.getItem('invoice_app_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// Interceptor to handle 401 unauthorized
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      (error.response?.status === 401 || error.response?.status === 403) &&
      typeof window !== 'undefined' &&
      !error.config?.url?.includes('/auth/login') &&
      !error.config?.url?.includes('/auth/register')
    ) {
      // Only force-logout on auth token failure (401 or server's expired-token 403)
      const errMsg = String(error.response?.data?.error || '').toLowerCase();
      const isTokenFailure =
        error.response?.status === 401 ||
        errMsg.includes('token') ||
        errMsg.includes('expired');
      if (isTokenFailure) {
        localStorage.removeItem('invoice_app_token');
        localStorage.removeItem('invoice_app_user');
        localStorage.removeItem('invoice_app_business');
        sessionStorage.removeItem('invoice_app_token');
        sessionStorage.removeItem('invoice_app_user');
        sessionStorage.removeItem('invoice_app_business');
        if (
          !window.location.pathname.startsWith('/login') &&
          !window.location.pathname.startsWith('/register')
        ) {
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  }
);

