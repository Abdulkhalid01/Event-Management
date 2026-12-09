import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import QRCode from 'qrcode';
import { CalendarDays, CheckCircle2, Download, Mail, MapPin, Ticket } from 'lucide-react';
import { formatDate } from '../../utils/formatters';

export function RegistrationConfirmationPage() {
  const { slug, registrationId } = useParams();
  const location = useLocation();
  const [qrDataUrl, setQrDataUrl] = useState('');

  const stored = sessionStorage.getItem(`reg_confirm_${registrationId}`);
  const confirmation = location.state || (stored ? JSON.parse(stored) : null);
  const reg = confirmation?.registration;

  useEffect(() => {
    const payload = JSON.stringify({
      registrationId: reg?.registrationId || registrationId,
      eventSlug: slug,
      participant: reg?.participantName || '',
      ticket: reg?.ticketCategoryName || '',
    });

    QRCode.toDataURL(payload, { width: 240, margin: 2 })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [reg, registrationId, slug]);

  const handleDownloadTicket = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `${reg?.registrationId || registrationId}-ticket-qr.png`;
    link.click();
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="bg-gradient-to-r from-indigo-600 to-sky-500 px-6 py-8 text-center text-white">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-white/20 backdrop-blur">
            <CheckCircle2 className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-2xl font-extrabold">Registration Confirmed!</h1>
          <p className="mt-1 text-sm text-white/90">
            Your free pass has been reserved. Keep your Registration ID for check-in.
          </p>
        </div>

        <div className="space-y-6 p-6 sm:p-8">
          <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-4 text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
              Unique Registration ID
            </p>
            <p className="mt-1 font-mono text-2xl font-extrabold tracking-wide text-slate-900">
              {reg?.registrationId || registrationId}
            </p>
          </div>

          {reg && (
            <div className="space-y-3 rounded-xl border border-slate-200 p-4 text-sm">
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Event Name</span>
                <span className="text-right font-semibold text-slate-900">{reg.eventTitle}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Participant Name</span>
                <span className="text-right font-semibold text-slate-900">
                  {reg.participantName}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Ticket Category</span>
                <span className="inline-flex items-center gap-1 font-semibold text-indigo-600">
                  <Ticket className="h-4 w-4" />
                  {reg.ticketCategoryName} (Free)
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Registration Status</span>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                  {reg.status}
                </span>
              </div>
              <div className="border-t border-slate-100 pt-3 text-xs text-slate-600">
                <div className="flex items-center gap-2">
                  <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
                  <span>
                    {formatDate(reg.eventDate)} • {reg.startTime} - {reg.endTime}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 text-slate-400" />
                  <span>{reg.venue}</span>
                </div>
              </div>
            </div>
          )}

          {confirmation?.emailSent && (
            <div className="flex items-center gap-2.5 rounded-lg bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
              <Mail className="h-4 w-4 shrink-0" />
              <span>
                Confirmation email dispatched to <strong>{reg?.participantEmail}</strong>.
              </span>
            </div>
          )}

          {/* QR Code Ticket */}
          {qrDataUrl && (
            <div className="flex flex-col items-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5">
              <img
                src={qrDataUrl}
                alt={`QR Ticket ${reg?.registrationId || registrationId}`}
                className="h-40 w-40 rounded-lg border border-slate-200 bg-white p-2"
              />
              <button
                type="button"
                onClick={handleDownloadTicket}
                className="btn-secondary mt-3 py-2 text-xs"
              >
                <Download className="h-3.5 w-3.5" />
                Download QR Ticket
              </button>
            </div>
          )}

          <div className="flex justify-center pt-2">
            <Link to={`/event/${slug}`} className="btn-primary">
              Back to Event Page
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
