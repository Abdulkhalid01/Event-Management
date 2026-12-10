import { API_BASE_URL } from '../services/api';

/**
 * Builds a non-sensitive QR verification URL linked directly to the backend ticket verification endpoint.
 */
export function buildTicketQrPayload(registrationId, eventSlug) {
  const cleanId = String(registrationId || '').trim();
  const cleanSlug = String(eventSlug || '').trim();
  const origin =
    typeof window !== 'undefined' && window.location?.origin ? window.location.origin : '';

  const baseApi = API_BASE_URL.startsWith('http')
    ? API_BASE_URL.replace(/\/+$/, '')
    : `${origin}${API_BASE_URL.startsWith('/') ? '' : '/'}${API_BASE_URL.replace(/\/+$/, '')}`;

  const query = cleanSlug ? `?event=${encodeURIComponent(cleanSlug)}` : '';
  return `${baseApi}/public/tickets/${encodeURIComponent(cleanId)}/verify${query}`;
}
