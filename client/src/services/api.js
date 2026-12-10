import axios from 'axios';

function normalizeApiBaseUrl(rawUrl) {
  const trimmed = typeof rawUrl === 'string' ? rawUrl.trim().replace(/\/+$/, '') : '';
  if (!trimmed) return '/api';
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
}

export const API_BASE_URL = normalizeApiBaseUrl(
  import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL
);

const isInvalidProdApiUrl =
  import.meta.env.PROD &&
  (API_BASE_URL === '/api' || /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(API_BASE_URL));

if (isInvalidProdApiUrl) {
  console.error(
    '[API Config] VITE_API_BASE_URL is not configured for production. Set VITE_API_BASE_URL in Vercel to your HTTPS Render backend URL (e.g. https://your-api.onrender.com/api).'
  );
}

function createApiClient(tokenKey, skipCleanupPaths = []) {
  const instance = axios.create({
    baseURL: API_BASE_URL,
    withCredentials: true,
    timeout: 45000,
  });

  instance.interceptors.request.use((config) => {
    const token = localStorage.getItem(tokenKey);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  });

  instance.interceptors.response.use(
    (response) => response,
    (error) => {
      if (error.response?.status === 401) {
        const url = error.config?.url || '';
        const shouldSkip = skipCleanupPaths.some((path) => url.includes(path));
        if (!shouldSkip) {
          localStorage.removeItem(tokenKey);
        }
      }
      return Promise.reject(error);
    }
  );

  return instance;
}

const api = createApiClient('org_token', ['/auth/login', '/auth/register']);

export const adminApi = createApiClient('admin_token', ['/admin/login']);

export function buildMultipartConfig(onUploadProgress) {
  const config = {
    headers: { 'Content-Type': 'multipart/form-data' },
  };
  if (typeof onUploadProgress === 'function') {
    config.onUploadProgress = (progressEvent) => {
      if (!progressEvent.total) return;
      const percent = Math.min(100, Math.round((progressEvent.loaded * 100) / progressEvent.total));
      onUploadProgress(percent);
    };
  }
  return config;
}

export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }

  if (!error?.response) {
    if (error?.code === 'ECONNABORTED') {
      return 'Request timed out. The server may be waking up—please try again in a few seconds.';
    }
    if (isInvalidProdApiUrl) {
      return 'API URL is not configured for production. Set VITE_API_BASE_URL in Vercel to your Render backend URL and redeploy.';
    }
    if (error?.message === 'Network Error' || error?.code === 'ERR_NETWORK') {
      return 'Cannot connect to the server. Verify the backend is running, CORS allows this domain, and your HTTPS API URL is set.';
    }
  }

  return error?.message || fallback;
}

export default api;
