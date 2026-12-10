import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Loader2,
  Mail,
  MapPin,
  Sparkles,
  Ticket,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { formatDate, formatEventTimeRange } from '../../utils/formatters';
import { PageNavigation } from '../../components/PageNavigation';
import { LoadingState } from '../../components/LoadingState';
import { StatusBadge } from '../../components/StatusBadge';
import { fetchPublicRegistrationTicket } from '../../services/publicService';
import { getErrorMessage } from '../../services/api';
import { buildTicketQrPayload } from '../../utils/ticketQr';

export function RegistrationConfirmationPage() {
  const { slug, registrationId } = useParams();
  const location = useLocation();

  const stored = sessionStorage.getItem(`reg_confirm_${registrationId}`);
  const initialConfirmation = location.state || (stored ? JSON.parse(stored) : null);

  const [reg, setReg] = useState(initialConfirmation?.registration || null);
  const [emailSent] = useState(Boolean(initialConfirmation?.emailSent));
  const [loading, setLoading] = useState(!initialConfirmation?.registration);
  const [loadError, setLoadError] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  // Sync live ticket details from MongoDB so status, event date/time/location are always accurate
  useEffect(() => {
    let active = true;
    fetchPublicRegistrationTicket(slug, registrationId)
      .then((dbTicket) => {
        if (!active) return;
        setReg((prev) => ({
          ...(prev || {}),
          ...dbTicket,
        }));
        setLoadError('');
      })
      .catch((err) => {
        if (!active) return;
        if (!initialConfirmation?.registration) {
          setLoadError(getErrorMessage(err, 'Ticket registration not found.'));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug, registrationId]);

  useEffect(() => {
    if (!reg?.registrationId && !registrationId) return;
    const qrPayload = buildTicketQrPayload(reg?.registrationId || registrationId, reg?.eventSlug || slug);

    QRCode.toDataURL(qrPayload, {
      width: 320,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#14213D', light: '#FFFFFF' },
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [reg?.registrationId, reg?.eventSlug, registrationId, slug]);

  const handleDownloadTicket = async () => {
    if (!reg) return;
    setDownloadingPdf(true);
    try {
      const { downloadTicketPdf } = await import('../../utils/ticketPdf');
      await downloadTicketPdf({
        ...reg,
        eventSlug: reg.eventSlug || slug,
      });
      toast.success('Event ticket PDF downloaded!');
    } catch (err) {
      toast.error(err?.message || 'Failed to generate ticket PDF.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  if (loading) {
    return <LoadingState fullScreen message="Loading your event ticket..." />;
  }

  if (loadError || !reg) {
    return (
      <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#1E293B]">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:px-6">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
            <PageNavigation fallbackTo={`/event/${slug}`} />
            <Link to="/" className="flex items-center gap-2 text-sm font-bold text-[#14213D]">
              <Sparkles className="h-4 w-4 text-[#2563EB]" />
              <span>EventHub</span>
            </Link>
          </div>
        </header>
        <main className="flex flex-1 items-center justify-center px-4 py-12 text-center">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-[#DC2626]">
              <AlertCircle className="h-6 w-6" />
            </div>
            <h1 className="text-xl font-bold text-[#14213D]">Ticket Not Found</h1>
            <p className="mt-2 text-sm text-[#64748B]">
              {loadError || 'We could not locate this registration ticket.'}
            </p>
            <div className="mt-6 flex justify-center">
              <Link to={`/event/${slug}`} className="btn-primary">
                View Event Page
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const statusNormalized = String(reg.status || 'Confirmed').toLowerCase();

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#1E293B]">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:px-6">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <PageNavigation fallbackTo={`/event/${slug}`} />
          <Link to="/" className="flex items-center gap-2 text-sm font-bold text-[#14213D]">
            <Sparkles className="h-4 w-4 text-[#2563EB]" />
            <span>EventHub</span>
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {/* Ticket Header */}
          <div className="bg-[#14213D] px-6 py-7 text-center text-white">
            <div
              className={`mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full ${
                statusNormalized === 'cancelled'
                  ? 'bg-[#DC2626]/20 text-red-300'
                  : statusNormalized === 'pending'
                  ? 'bg-amber-500/20 text-amber-300'
                  : 'bg-[#16A34A]/20 text-[#4ADE80]'
              }`}
            >
              {statusNormalized === 'cancelled' ? (
                <XCircle className="h-8 w-8" />
              ) : (
                <CheckCircle2 className="h-8 w-8" />
              )}
            </div>
            <h1 className="text-2xl font-extrabold">
              {statusNormalized === 'cancelled'
                ? 'Registration Cancelled'
                : statusNormalized === 'pending'
                ? 'Registration Pending'
                : 'Registration Confirmed!'}
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              Your official EventHub pass is ready. Download your PDF ticket for check-in.
            </p>
          </div>

          {/* Ticket Body */}
          <div className="space-y-6 p-6 sm:p-8">
            <div className="rounded-xl border border-blue-100 bg-[#EFF6FF] p-4 text-center">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
                Unique Registration ID
              </p>
              <p className="mt-1 font-mono text-2xl font-extrabold tracking-wide text-[#14213D]">
                {reg.registrationId}
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-12 md:items-center">
              {/* Event & Registration Details */}
              <div className="space-y-3 rounded-xl border border-slate-200 p-4 text-sm md:col-span-7">
                <div className="flex items-start justify-between gap-3">
                  <span className="text-[#64748B]">Event Name</span>
                  <span className="text-right font-semibold text-[#1E293B]">{reg.eventTitle}</span>
                </div>
                {reg.participantName && (
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-[#64748B]">Participant</span>
                    <span className="text-right font-semibold text-[#1E293B]">
                      {reg.participantName}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[#64748B]">Ticket Category</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#2563EB]">
                    <Ticket className="h-4 w-4 shrink-0" />
                    {reg.ticketCategoryName}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[#64748B]">Registration Status</span>
                  <StatusBadge status={reg.status} />
                </div>

                <div className="space-y-2 border-t border-slate-100 pt-3 text-xs text-[#64748B]">
                  <div className="flex items-start gap-2">
                    <CalendarDays className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2563EB]" />
                    <span className="font-medium text-[#1E293B]">
                      {formatDate(reg.eventDate, 'dddd, MMM D, YYYY')}
                    </span>
                  </div>
                  <div className="flex items-start gap-2">
                    <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2563EB]" />
                    <span className="font-medium text-[#1E293B]">
                      {formatEventTimeRange(reg.startTime, reg.endTime)}
                    </span>
                  </div>
                  <div className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2563EB]" />
                    <span className="font-medium text-[#1E293B]">{reg.venue}</span>
                  </div>
                </div>
              </div>

              {/* QR Code Stub */}
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-[#F8FAFC] p-5 md:col-span-5">
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
                  Scan to Verify
                </p>
                {qrDataUrl && (
                  <img
                    src={qrDataUrl}
                    alt={`QR Ticket ${reg.registrationId}`}
                    className="h-40 w-40 rounded-lg border border-slate-200 bg-white p-2"
                  />
                )}
                <p className="mt-2 font-mono text-xs font-semibold text-[#14213D]">
                  {reg.registrationId}
                </p>
                <button
                  type="button"
                  onClick={handleDownloadTicket}
                  disabled={downloadingPdf || !qrDataUrl}
                  className="btn-blue mt-3 w-full py-2.5 text-xs"
                >
                  {downloadingPdf ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Generating PDF...</span>
                    </>
                  ) : (
                    <>
                      <Download className="h-3.5 w-3.5" />
                      <span>Download Ticket (PDF)</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {emailSent && reg.participantEmail && (
              <div className="flex items-center gap-2.5 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-xs font-medium text-[#16A34A]">
                <Mail className="h-4 w-4 shrink-0" />
                <span>
                  Confirmation email dispatched to <strong>{reg.participantEmail}</strong>.
                </span>
              </div>
            )}

            <div className="flex justify-center pt-1">
              <Link to={`/event/${slug}`} className="btn-secondary">
                <ExternalLink className="h-4 w-4" />
                <span>View Event Page</span>
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
