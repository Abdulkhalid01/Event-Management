import nodemailer from 'nodemailer';
import dayjs from 'dayjs';
import env from '../config/env.js';

let cachedTransporter = null;

function getTransporter() {
  if (cachedTransporter) return cachedTransporter;

  if (env.smtp.host && env.smtp.user && env.smtp.pass) {
    cachedTransporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.secure,
      auth: {
        user: env.smtp.user,
        pass: env.smtp.pass,
      },
    });
    return cachedTransporter;
  }

  // Fallback JSON/stream transport when SMTP credentials are not configured (development/test)
  cachedTransporter = nodemailer.createTransport({
    jsonTransport: true,
  });
  return cachedTransporter;
}

export async function sendRegistrationConfirmationEmail({
  to,
  participantName,
  registrationId,
  eventTitle,
  eventDate,
  startTime,
  endTime,
  venue,
  eventType,
  ticketCategoryName,
  organizerName,
}) {
  if (!to) return { sent: false, reason: 'No recipient email provided' };

  const formattedDate = dayjs(eventDate).format('dddd, MMMM D, YYYY');
  const subject = `Registration Confirmed: ${eventTitle} (${registrationId})`;

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
      <div style="background: #4F46E5; color: #ffffff; padding: 24px 28px;">
        <h1 style="margin: 0; font-size: 22px;">Registration Confirmed!</h1>
        <p style="margin: 6px 0 0; opacity: 0.9; font-size: 14px;">Your free pass for ${eventTitle}</p>
      </div>
      <div style="padding: 24px 28px; color: #0f172a;">
        <p style="margin-top: 0;">Hi <strong>${participantName}</strong>,</p>
        <p>Thank you for registering. Your seat is confirmed. Please keep your Registration ID handy for check-in.</p>
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin: 20px 0;">
          <p style="margin: 0 0 8px;"><strong>Registration ID:</strong> <span style="color: #4F46E5; font-family: monospace; font-size: 15px;">${registrationId}</span></p>
          <p style="margin: 0 0 8px;"><strong>Ticket Category:</strong> ${ticketCategoryName} (Free)</p>
          <p style="margin: 0 0 8px;"><strong>Date:</strong> ${formattedDate}</p>
          <p style="margin: 0 0 8px;"><strong>Time:</strong> ${startTime} - ${endTime}</p>
          <p style="margin: 0 0 8px;"><strong>Format:</strong> ${eventType}</p>
          <p style="margin: 0;"><strong>Venue / Location:</strong> ${venue}</p>
        </div>
        <p style="font-size: 13px; color: #64748b; margin-bottom: 0;">Organized by ${organizerName}</p>
      </div>
    </div>
  `;

  try {
    const transporter = getTransporter();
    const info = await transporter.sendMail({
      from: env.smtp.from,
      to,
      subject,
      text: `Registration Confirmed!\nRegistration ID: ${registrationId}\nEvent: ${eventTitle}\nTicket: ${ticketCategoryName}\nDate: ${formattedDate} (${startTime} - ${endTime})\nVenue: ${venue}`,
      html,
    });

    const isMockTransport = !env.smtp.host || !env.smtp.user || !env.smtp.pass;
    if (isMockTransport && env.nodeEnv !== 'test') {
      console.log(`[Email Dev Preview] Confirmation email generated for ${to} (Reg ID: ${registrationId})`);
    }

    return {
      sent: true,
      mode: isMockTransport ? 'preview' : 'smtp',
      messageId: info.messageId,
    };
  } catch (error) {
    console.error('Failed to send confirmation email:', error.message);
    return {
      sent: false,
      reason: error.message,
    };
  }
}
