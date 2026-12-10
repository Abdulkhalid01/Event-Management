import dayjs from 'dayjs';

export function formatDate(date, format = 'MMM D, YYYY') {
  if (!date) return '—';
  return dayjs(date).format(format);
}

export function formatDateTime(date) {
  if (!date) return '—';
  return dayjs(date).format('MMM D, YYYY • h:mm A');
}

export function formatEventTimeRange(startTime, endTime) {
  if (startTime && endTime) return `${startTime} - ${endTime}`;
  if (startTime) return startTime;
  if (endTime) return endTime;
  return 'Time to be announced';
}

export function toInputDate(date) {
  if (!date) return '';
  return dayjs(date).format('YYYY-MM-DD');
}

export function toInputDateTimeLocal(date) {
  if (!date) return '';
  return dayjs(date).format('YYYY-MM-DDTHH:mm');
}

export const FONT_FAMILY_MAP = {
  Inter: "'Inter', system-ui, sans-serif",
  Poppins: "'Poppins', system-ui, sans-serif",
  'Playfair Display': "'Playfair Display', Georgia, serif",
  'Space Grotesk': "'Space Grotesk', system-ui, sans-serif",
  System: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
};
