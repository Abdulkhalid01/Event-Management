import axios from 'axios';

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

function createApiClient(tokenKey, skipCleanupPaths = []) {
  const instance = axios.create({
    baseURL: API_BASE_URL,
    withCredentials: true,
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
  return error?.response?.data?.message || error?.message || fallback;
}

export default api;
