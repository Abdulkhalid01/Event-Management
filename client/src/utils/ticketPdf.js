import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import { formatDate, formatEventTimeRange } from './formatters';
import { buildTicketQrPayload } from './ticketQr';

export function buildTicketPdfFilename(eventTitle, registrationId) {
  const safeEventName = String(eventTitle || registrationId || 'Event')
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 60);

  return `EventHub_${safeEventName || 'Event'}_Ticket.pdf`;
}

function getStatusColors(status) {
  const normalized = String(status || 'Confirmed').toLowerCase();
  if (normalized === 'cancelled') {
    return { bg: [220, 38, 38], text: [255, 255, 255], label: 'CANCELLED' };
  }
  if (normalized === 'pending') {
    return { bg: [217, 119, 6], text: [255, 255, 255], label: 'PENDING' };
  }
  return { bg: [22, 163, 74], text: [255, 255, 255], label: 'CONFIRMED' };
}

/**
 * Generates and downloads a complete, high-resolution PDF event ticket containing
 * EventHub branding, all event/registration details, and a scannable QR code.
 */
export async function downloadTicketPdf(ticket) {
  if (!ticket?.registrationId) {
    throw new Error('Registration details are required to generate the ticket PDF.');
  }

  const qrPayload = buildTicketQrPayload(ticket.registrationId, ticket.eventSlug);
  const qrDataUrl = await QRCode.toDataURL(qrPayload, {
    width: 512,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#14213D',
      light: '#FFFFFF',
    },
  });

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'pt',
    format: [720, 360],
    compress: true,
  });

  // Outer light grey canvas (#F8FAFC)
  doc.setFillColor(248, 250, 252);
  doc.rect(0, 0, 720, 360, 'F');

  // Main white ticket card (#FFFFFF)
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(1);
  doc.roundedRect(20, 20, 680, 320, 12, 12, 'FD');

  // Deep Navy top branding banner (#14213D)
  doc.setFillColor(20, 33, 61);
  doc.roundedRect(20, 20, 680, 58, 12, 12, 'F');
  doc.rect(20, 56, 680, 22, 'F'); // square bottom edge of top header

  // EventHub Brand Mark
  doc.setFillColor(37, 99, 235);
  doc.roundedRect(42, 34, 28, 28, 6, 6, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(255, 255, 255);
  doc.text('E', 51.5, 52.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(255, 255, 255);
  doc.text('EventHub', 80, 48);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225);
  doc.text('OFFICIAL EVENT ENTRY PASS', 80, 61);

  // Registration Status Pill in Header Right
  const statusStyle = getStatusColors(ticket.status);
  const pillW = 96;
  const pillX = 680 - pillW;
  doc.setFillColor(...statusStyle.bg);
  doc.roundedRect(pillX, 37, pillW, 24, 12, 12, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...statusStyle.text);
  doc.text(statusStyle.label, pillX + pillW / 2, 52, { align: 'center' });

  // Left Main Body (x: 42 .. 468)
  const leftX = 42;
  const leftMaxW = 420;
  let cursorY = 104;

  // Event label + full Event Name
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text('EVENT', leftX, cursorY);
  cursorY += 18;

  const eventTitle = String(ticket.eventTitle || 'EventHub Event').trim();
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(20, 33, 61);
  const titleLines = doc.splitTextToSize(eventTitle, leftMaxW).slice(0, 2);
  doc.text(titleLines, leftX, cursorY);
  cursorY += titleLines.length * 20 + 6;

  // Ticket Category Badge
  const categoryText = `Ticket Category: ${ticket.ticketCategoryName || 'General Pass'}`;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  const catWidth = Math.min(leftMaxW, doc.getTextWidth(categoryText) + 22);
  doc.setFillColor(239, 246, 255);
  doc.setDrawColor(191, 219, 254);
  doc.roundedRect(leftX, cursorY - 12, catWidth, 22, 6, 6, 'FD');
  doc.setTextColor(37, 99, 235);
  doc.text(categoryText, leftX + 11, cursorY + 2);
  cursorY += 24;

  // Horizontal subtle divider
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.8);
  doc.line(leftX, cursorY, 462, cursorY);
  cursorY += 18;

  // Event Date & Event Time (2 Columns)
  const col2X = 258;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text('EVENT DATE', leftX, cursorY);
  doc.text('EVENT TIME', col2X, cursorY);

  cursorY += 14;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(30, 41, 59);
  doc.text(
    ticket.eventDate ? formatDate(ticket.eventDate, 'dddd, MMM D, YYYY') : 'Date to be announced',
    leftX,
    cursorY
  );
  doc.text(formatEventTimeRange(ticket.startTime, ticket.endTime), col2X, cursorY);

  cursorY += 22;

  // Event Location (Full Width wrapped)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text('EVENT LOCATION', leftX, cursorY);

  cursorY += 14;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(30, 41, 59);
  const venueText = String(ticket.venue || 'Location to be announced').trim();
  const venueLines = doc.splitTextToSize(venueText, leftMaxW).slice(0, 2);
  doc.text(venueLines, leftX, cursorY);

  // Bottom ticket footer line in main body
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  const footerParts = [`Status: ${ticket.status || 'Confirmed'}`];
  if (ticket.organizerName) footerParts.push(`Organizer: ${ticket.organizerName}`);
  doc.text(footerParts.join('  |  '), leftX, 322);

  // Perforated vertical divider (x: 486)
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(1);
  doc.setLineDashPattern([4, 4], 0);
  doc.line(486, 84, 486, 334);
  doc.setLineDashPattern([], 0);

  // Bottom cutout notch at perforation
  doc.setFillColor(248, 250, 252);
  doc.circle(486, 340, 8, 'F');

  // Right QR Stub Panel (x: 502..684)
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(502, 92, 182, 234, 10, 10, 'FD');

  const stubCenterX = 593;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(37, 99, 235);
  doc.text('SCAN TO VERIFY', stubCenterX, 110, { align: 'center' });

  // White QR Container + Scannable QR Image
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(523, 120, 140, 140, 8, 8, 'FD');
  doc.addImage(qrDataUrl, 'PNG', 527, 124, 132, 132);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text('REGISTRATION ID', stubCenterX, 278, { align: 'center' });

  doc.setFont('courier', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(20, 33, 61);
  doc.text(String(ticket.registrationId), stubCenterX, 293, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text('Verify at EventHub Check-In', stubCenterX, 312, { align: 'center' });

  // Re-stroke outer card border cleanly on top
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(1);
  doc.roundedRect(20, 20, 680, 320, 12, 12, 'S');

  doc.save(buildTicketPdfFilename(ticket.eventTitle, ticket.registrationId));
}
