import api, { buildMultipartConfig } from './api';

export async function fetchEvents(params = {}) {
  const { data } = await api.get('/events', { params });
  return data.data.events;
}

export async function fetchEventById(id) {
  const { data } = await api.get(`/events/${id}`);
  return data.data.event;
}

export async function createEvent(formData, onUploadProgress) {
  const { data } = await api.post('/events', formData, buildMultipartConfig(onUploadProgress));
  return data.data.event;
}

export async function updateEvent(id, formData, onUploadProgress) {
  const { data } = await api.put(`/events/${id}`, formData, buildMultipartConfig(onUploadProgress));
  return data.data.event;
}

export async function deleteEvent(id) {
  const { data } = await api.delete(`/events/${id}`);
  return data.data;
}

export async function uploadEventAsset(file, onUploadProgress) {
  const formData = new FormData();
  formData.append('image', file);
  const { data } = await api.post(
    '/events/upload',
    formData,
    buildMultipartConfig(onUploadProgress)
  );
  return {
    imageUrl: data.data.imageUrl || data.data.url,
    publicId: data.data.publicId || '',
  };
}

export async function deleteEventMedia(publicId) {
  const { data } = await api.delete('/events/media', {
    data: { publicId },
  });
  return data.data;
}

export async function saveLandingPageConfig(id, config) {
  const { data } = await api.put(`/events/${id}/landing-page`, config);
  return data.data.event;
}

export async function saveRegistrationFormSchema(id, fields) {
  const { data } = await api.put(`/events/${id}/registration-form`, { fields });
  return data.data.event;
}

export async function saveTicketCategories(id, payload) {
  const { data } = await api.put(`/events/${id}/tickets`, payload);
  return data.data.event;
}

export async function publishEvent(id) {
  const { data } = await api.post(`/events/${id}/publish`);
  return data.data.event;
}

export async function unpublishEvent(id) {
  const { data } = await api.post(`/events/${id}/unpublish`);
  return data.data.event;
}

export async function cancelEvent(id) {
  const { data } = await api.post(`/events/${id}/cancel`);
  return data.data.event;
}

export async function closeEventRegistrations(id) {
  const { data } = await api.post(`/events/${id}/close-registrations`);
  return data.data.event;
}

export async function reopenEventRegistrations(id) {
  const { data } = await api.post(`/events/${id}/reopen-registrations`);
  return data.data.event;
}

export async function fetchEventStats(id) {
  const { data } = await api.get(`/events/${id}/stats`);
  return data.data;
}

export async function fetchEventRegistrations(id, params = {}) {
  const { data } = await api.get(`/events/${id}/registrations`, { params });
  return data.data;
}

export async function fetchRegistrationDetail(eventId, registrationId) {
  const { data } = await api.get(`/events/${eventId}/registrations/${registrationId}`);
  return data.data.registration;
}

export async function downloadRegistrationsCsv(eventId, params = {}) {
  const response = await api.get(`/events/${eventId}/registrations/export`, {
    params,
    responseType: 'blob',
  });
  const disposition = response.headers['content-disposition'] || '';
  const match = disposition.match(/filename="?([^"]+)"?/);
  const filename = match ? match[1] : `event-${eventId}-registrations.csv`;

  const url = window.URL.createObjectURL(new Blob([response.data], { type: 'text/csv;charset=utf-8;' }));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}
