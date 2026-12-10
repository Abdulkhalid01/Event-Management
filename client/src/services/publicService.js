import api from './api';

export async function fetchPublicEvent(slug) {
  const { data } = await api.get(`/public/events/${slug}`);
  return data.data.event;
}

export async function submitPublicRegistration(slug, payload) {
  const { data } = await api.post(`/public/events/${slug}/register`, payload);
  return data.data;
}

export async function fetchPublicRegistrationTicket(slug, registrationId) {
  const { data } = await api.get(
    `/public/events/${encodeURIComponent(slug)}/registrations/${encodeURIComponent(registrationId)}`
  );
  return data.data.registration;
}
