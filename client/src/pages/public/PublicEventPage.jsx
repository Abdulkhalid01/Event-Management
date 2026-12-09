import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Lock, Ticket } from 'lucide-react';
import toast from 'react-hot-toast';
import { fetchPublicEvent, submitPublicRegistration } from '../../services/publicService';
import { getErrorMessage } from '../../services/api';
import { LoadingState } from '../../components/LoadingState';
import { LandingPageRenderer } from '../../components/LandingPageRenderer';
import { DynamicFieldInput } from '../../components/DynamicFieldInput';
import { formatDateTime } from '../../utils/formatters';

const EMAIL_REGEX = /^\S+@\S+\.\S+$/;
const PHONE_REGEX = /^[+]?[(]?[0-9]{1,4}[)]?[-\s./0-9]{6,16}$/;

export function PublicEventPage() {
  const { slug } = useParams();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFoundError, setNotFoundError] = useState('');

  const [selectedTicketId, setSelectedTicketId] = useState('');
  const [answers, setAnswers] = useState({});
  const [fallbackEmail, setFallbackEmail] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setLoading(true);
    setNotFoundError('');
    fetchPublicEvent(slug)
      .then((ev) => {
        setEvent(ev);
        const firstAvailable = (ev.ticketCategories || []).find(
          (t) => t.availabilityStatus === 'available'
        );
        if (firstAvailable) {
          setSelectedTicketId(firstAvailable._id);
        }
      })
      .catch((err) => {
        setNotFoundError(getErrorMessage(err, 'This event is unavailable or not published.'));
      })
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return <LoadingState fullScreen message="Loading event page..." />;
  }

  if (notFoundError || !event) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">Event Not Available</h1>
          <p className="mt-2 text-sm text-slate-600">
            {notFoundError || 'This event is either unpublished or does not exist.'}
          </p>
        </div>
      </div>
    );
  }

  const hasEmailField = (event.registrationFormSchema || []).some((f) => f.type === 'email');

  const validateClientForm = () => {
    const errs = {};
    if (!selectedTicketId) {
      errs.ticketCategoryId = 'Please select a ticket category.';
    }

    for (const field of event.registrationFormSchema || []) {
      const val = answers[field.id];
      if (field.type === 'checkbox') {
        if (field.options && field.options.length > 0) {
          if (field.required && (!Array.isArray(val) || val.length === 0)) {
            errs[field.id] = `${field.label} is required.`;
          }
        } else if (field.required && !val) {
          errs[field.id] = `${field.label} must be checked.`;
        }
        continue;
      }

      const str = val === undefined || val === null ? '' : String(val).trim();
      if (field.required && !str) {
        errs[field.id] = `${field.label} is required.`;
        continue;
      }
      if (str) {
        if (field.type === 'email' && !EMAIL_REGEX.test(str)) {
          errs[field.id] = `Please enter a valid email address.`;
        } else if (field.type === 'phone' && !PHONE_REGEX.test(str)) {
          errs[field.id] = `Please enter a valid phone number.`;
        } else if (field.type === 'number' && Number.isNaN(Number(str))) {
          errs[field.id] = `${field.label} must be a number.`;
        }
      }
    }

    if (!hasEmailField) {
      if (!fallbackEmail.trim() || !EMAIL_REGEX.test(fallbackEmail.trim())) {
        errs.fallbackEmail = 'A valid email is required to deliver your ticket confirmation.';
      }
    }

    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    if (!validateClientForm()) {
      toast.error('Please fix the highlighted form errors.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await submitPublicRegistration(slug, {
        ticketCategoryId: selectedTicketId,
        answers,
        fallbackEmail: hasEmailField ? undefined : fallbackEmail.trim(),
      });

      sessionStorage.setItem(
        `reg_confirm_${result.registration.registrationId}`,
        JSON.stringify(result)
      );
      toast.success('Registration confirmed!');
      navigate(`/event/${slug}/confirmation/${result.registration.registrationId}`, {
        state: result,
      });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Registration failed. Please try again.'));
      // Refresh public event in case capacity changed concurrently
      fetchPublicEvent(slug).then(setEvent).catch(() => {});
    } finally {
      setSubmitting(false);
    }
  };

  const theme = event.landingPageConfig?.theme || {};
  const primaryColor = theme.primaryColor || '#4F46E5';
  const surfaceColor = theme.surfaceColor || '#FFFFFF';

  const registrationCard = (
    <div
      style={{ backgroundColor: surfaceColor }}
      className="rounded-2xl border border-slate-200 p-6 shadow-md sm:p-8"
    >
      <div className="mb-6 flex flex-col gap-2 border-b border-slate-200/70 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold" style={{ color: primaryColor }}>
            Event Registration
          </h2>
          <p className="text-sm opacity-75">
            Select a free pass and complete your details below.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
          {event.remainingSeats} / {event.maxRegistrations} seats remaining
        </span>
      </div>

      {!event.canRegister ? (
        <div className="flex flex-col items-center rounded-xl border border-amber-200 bg-amber-50 p-6 text-center text-amber-900">
          <Lock className="mb-2 h-7 w-7 text-amber-600" />
          <h3 className="text-base font-bold">Registrations Currently Unavailable</h3>
          <p className="mt-1 text-sm text-amber-800">
            {event.remainingSeats <= 0
              ? 'This event has reached full capacity.'
              : !event.registrationsOpen
              ? 'The organizer has closed registrations for this event.'
              : 'No ticket categories are currently within their open registration window.'}
          </p>
        </div>
      ) : (
        <form onSubmit={handleRegisterSubmit} className="space-y-6" noValidate>
          {/* Ticket Selection */}
          <div>
            <label className="mb-2.5 flex items-center gap-2 text-sm font-semibold">
              <Ticket className="h-4 w-4" style={{ color: primaryColor }} />
              Select Free Ticket Category <span className="text-rose-500">*</span>
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              {event.ticketCategories.map((cat) => {
                const isAvailable = cat.availabilityStatus === 'available';
                const isSelected = selectedTicketId === cat._id;
                const statusBadge =
                  cat.availabilityStatus === 'available'
                    ? `${cat.remaining} left`
                    : cat.availabilityStatus === 'sold_out'
                    ? 'Sold Out'
                    : cat.availabilityStatus === 'upcoming'
                    ? `Opens ${formatDateTime(cat.startDate)}`
                    : cat.availabilityStatus === 'ended'
                    ? 'Registration Ended'
                    : 'Closed';

                return (
                  <button
                    key={cat._id}
                    type="button"
                    disabled={!isAvailable}
                    onClick={() => {
                      setSelectedTicketId(cat._id);
                      setFieldErrors((prev) => ({ ...prev, ticketCategoryId: undefined }));
                    }}
                    className={`flex flex-col justify-between rounded-xl border p-4 text-left transition ${
                      isSelected
                        ? 'border-2 bg-indigo-50/40 shadow-sm'
                        : 'border-slate-200 hover:border-slate-300'
                    } ${!isAvailable ? 'cursor-not-allowed opacity-55' : ''}`}
                    style={isSelected ? { borderColor: primaryColor } : undefined}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-bold text-slate-900">{cat.name}</p>
                        {cat.description && (
                          <p className="mt-0.5 text-xs text-slate-500">{cat.description}</p>
                        )}
                      </div>
                      {isSelected && (
                        <CheckCircle2 className="h-5 w-5 shrink-0" style={{ color: primaryColor }} />
                      )}
                    </div>

                    <div className="mt-3 flex items-center justify-between text-xs">
                      <span className="font-bold text-emerald-700">FREE</span>
                      <span
                        className={`rounded-full px-2 py-0.5 font-semibold ${
                          isAvailable
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {statusBadge}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
            {fieldErrors.ticketCategoryId && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.ticketCategoryId}</p>
            )}
          </div>

          {/* Dynamic Form Fields */}
          <div className="space-y-4 rounded-xl border border-slate-200/80 bg-white p-5 text-slate-900">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">
              Participant Details
            </h3>

            {(event.registrationFormSchema || []).map((field) => (
              <DynamicFieldInput
                key={field.id}
                field={field}
                value={answers[field.id]}
                error={fieldErrors[field.id]}
                onChange={(val) => {
                  setAnswers((prev) => ({ ...prev, [field.id]: val }));
                  setFieldErrors((prev) => ({ ...prev, [field.id]: undefined }));
                }}
              />
            ))}

            {!hasEmailField && (
              <div>
                <label
                  htmlFor="fallbackEmail"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Confirmation Email Address <span className="text-rose-500">*</span>
                </label>
                <input
                  id="fallbackEmail"
                  type="email"
                  value={fallbackEmail}
                  onChange={(e) => {
                    setFallbackEmail(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, fallbackEmail: undefined }));
                  }}
                  placeholder="you@example.com"
                  className="input-base"
                />
                {fieldErrors.fallbackEmail && (
                  <p className="mt-1 text-xs text-rose-600">{fieldErrors.fallbackEmail}</p>
                )}
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            style={{ backgroundColor: primaryColor }}
            className="w-full rounded-xl px-6 py-3.5 text-sm font-bold text-white shadow-md transition hover:opacity-95 disabled:opacity-60"
          >
            {submitting ? 'Confirming Registration...' : 'Complete Free Registration'}
          </button>
        </form>
      )}
    </div>
  );

  return (
    <LandingPageRenderer
      event={event}
      config={event.landingPageConfig}
      registrationSlot={registrationCard}
    />
  );
}
