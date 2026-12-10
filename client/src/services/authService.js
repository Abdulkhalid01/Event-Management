import api, { buildMultipartConfig } from './api';

export async function registerOrganization(formData, onUploadProgress) {
  const { data } = await api.post(
    '/auth/register',
    formData,
    buildMultipartConfig(onUploadProgress)
  );
  return data.data;
}

export async function loginOrganization(credentials) {
  const { data } = await api.post('/auth/login', credentials);
  return data.data;
}

export async function logoutOrganization() {
  await api.post('/auth/logout');
}

export async function fetchCurrentOrganization() {
  const { data } = await api.get('/auth/me');
  return data.data.organization;
}

export async function updateOrganizationProfile(formData, onUploadProgress) {
  const { data } = await api.put(
    '/organization/profile',
    formData,
    buildMultipartConfig(onUploadProgress)
  );
  return data.data.organization;
}

export async function fetchDashboardStats() {
  const { data } = await api.get('/dashboard/stats');
  return data.data;
}
