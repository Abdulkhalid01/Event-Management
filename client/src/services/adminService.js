import { adminApi } from './api';

export async function adminLogin(credentials) {
  const { data } = await adminApi.post('/admin/login', credentials);
  return data.data;
}

export async function adminLogout() {
  await adminApi.post('/admin/logout');
}

export async function fetchCurrentAdmin() {
  const { data } = await adminApi.get('/admin/me');
  return data.data.admin;
}

export async function fetchAdminOverview() {
  const { data } = await adminApi.get('/admin/overview');
  return data.data;
}

export async function fetchAdminOrganizations() {
  const { data } = await adminApi.get('/admin/organizations');
  return data.data.organizations;
}

export async function toggleOrganizationStatus(orgId, isActive) {
  const { data } = await adminApi.patch(`/admin/organizations/${orgId}/status`, { isActive });
  return data.data.organization;
}

export async function fetchAdminEvents() {
  const { data } = await adminApi.get('/admin/events');
  return data.data.events;
}

export async function takeDownAdminEvent(eventId, reason) {
  const { data } = await adminApi.post(`/admin/events/${eventId}/takedown`, { reason });
  return data.data.event;
}

export async function restoreAdminEvent(eventId) {
  const { data } = await adminApi.post(`/admin/events/${eventId}/restore`);
  return data.data.event;
}
