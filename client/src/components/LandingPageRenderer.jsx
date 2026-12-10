import {
  CalendarDays,
  CheckCircle2,
  Clock,
  Globe,
  HelpCircle,
  Mail,
  MapPin,
  Phone,
  Sparkles,
  Users,
} from 'lucide-react';
import { FONT_FAMILY_MAP, formatDate } from '../utils/formatters';
import { getMediaUrl } from '../utils/media';

function getButtonRadiusClass(buttonStyle) {
  if (buttonStyle === 'pill') return 'rounded-full';
  if (buttonStyle === 'square') return 'rounded-none';
  return 'rounded-lg';
}

export function LandingPageRenderer({
  event,
  config,
  isPreview = false,
  topBarSlot = null,
  registrationSlot = null,
}) {
  const theme = config?.theme || {};
  const primaryColor = theme.primaryColor || '#14213D';
  const accentColor = theme.accentColor || '#2563EB';
  const backgroundColor = theme.backgroundColor || '#F8FAFC';
  const surfaceColor = theme.surfaceColor || '#FFFFFF';
  const textColor = theme.textColor || '#1E293B';
  const fontFamily = FONT_FAMILY_MAP[theme.fontFamily] || FONT_FAMILY_MAP.Inter;
  const radiusClass = getButtonRadiusClass(theme.buttonStyle);

  const bannerSrc = getMediaUrl(config?.bannerUrl || event?.bannerUrl);
  const logoSrc = getMediaUrl(event?.logoUrl || event?.organization?.logoUrl);
  const visibleSections = (config?.sections || []).filter((s) => s.isVisible !== false);
  const highlights = (config?.highlights || []).filter((h) => h && h.trim());

  const scrollToRegister = () => {
    const el = document.getElementById('event-registration-section');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div
      style={{ backgroundColor, color: textColor, fontFamily }}
      className="min-h-screen transition-colors"
    >
      {topBarSlot}

      {/* Hero Banner */}
      <header
        className="relative overflow-hidden text-white"
        style={{
          backgroundColor: bannerSrc ? '#14213D' : primaryColor,
        }}
      >
        {bannerSrc && (
          <>
            <img
              src={bannerSrc}
              alt={config?.heading || event?.title}
              className="absolute inset-0 h-full w-full object-cover opacity-40"
            />
            <div
              className="absolute inset-0"
              style={{
                backgroundColor: `${primaryColor}CC`,
              }}
            />
          </>
        )}

        <div className="relative mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="flex flex-wrap items-center gap-3">
            {logoSrc && (
              <img
                src={logoSrc}
                alt={event?.title}
                className="h-14 w-14 rounded-xl border-2 border-white/30 bg-white object-cover shadow-lg"
              />
            )}
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
              <Sparkles className="h-3.5 w-3.5" />
              {event?.category} • {event?.eventType}
            </span>
            {isPreview && (
              <span className="rounded-full bg-amber-400 px-3 py-1 text-xs font-bold text-slate-900">
                Preview Mode
              </span>
            )}
          </div>

          <h1 className="mt-5 text-3xl font-extrabold tracking-tight sm:text-5xl">
            {config?.heading || event?.title}
          </h1>

          <p className="mt-4 max-w-3xl text-base leading-relaxed text-white/90 sm:text-lg">
            {config?.description || event?.description}
          </p>

          <div className="mt-7 flex flex-wrap gap-4 text-sm text-white/90">
            <div className="flex items-center gap-2 rounded-lg bg-white/10 px-3.5 py-2 backdrop-blur-sm">
              <CalendarDays className="h-4 w-4" />
              <span>{formatDate(event?.eventDate, 'dddd, MMM D, YYYY')}</span>
            </div>
            <div className="flex items-center gap-2 rounded-lg bg-white/10 px-3.5 py-2 backdrop-blur-sm">
              <Clock className="h-4 w-4" />
              <span>
                {event?.startTime} – {event?.endTime}
              </span>
            </div>
            <div className="flex items-center gap-2 rounded-lg bg-white/10 px-3.5 py-2 backdrop-blur-sm">
              <MapPin className="h-4 w-4" />
              <span>{event?.venue}</span>
            </div>
          </div>

          {!isPreview && (
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={scrollToRegister}
                style={{ backgroundColor: accentColor }}
                className={`${radiusClass} px-6 py-3 text-sm font-bold text-white shadow-lg transition hover:opacity-95`}
              >
                Register Now (Free)
              </button>
              {typeof event?.remainingSeats === 'number' && (
                <span className="inline-flex items-center gap-1.5 text-sm font-medium text-white/90">
                  <Users className="h-4 w-4" />
                  {event.remainingSeats} seat(s) remaining
                </span>
              )}
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-10 px-4 py-10 sm:px-6 sm:py-14">
        {/* Highlights */}
        {highlights.length > 0 && (
          <section
            style={{ backgroundColor: surfaceColor }}
            className="rounded-2xl border border-slate-200/80 p-6 shadow-sm sm:p-8"
          >
            <h2 className="text-lg font-bold" style={{ color: primaryColor }}>
              Event Highlights
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {highlights.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2.5 rounded-xl border border-slate-200/70 p-3.5"
                >
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" style={{ color: accentColor }} />
                  <span className="text-sm font-medium">{item}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Dynamic Sections */}
        {visibleSections.map((section) => (
          <section
            key={section.id}
            style={{ backgroundColor: surfaceColor }}
            className="overflow-hidden rounded-2xl border border-slate-200/80 p-6 shadow-sm sm:p-8"
          >
            <div className="flex flex-col gap-6 md:flex-row md:items-start">
              <div className="flex-1">
                <span
                  className="text-xs font-bold uppercase tracking-wider"
                  style={{ color: accentColor }}
                >
                  {section.type}
                </span>
                <h2 className="mt-1 text-2xl font-bold" style={{ color: primaryColor }}>
                  {section.title}
                </h2>
                {section.subtitle && (
                  <p className="mt-1 text-sm opacity-75">{section.subtitle}</p>
                )}
                {section.content && (
                  <p className="mt-4 whitespace-pre-line text-sm leading-relaxed opacity-90 sm:text-base">
                    {section.content}
                  </p>
                )}
              </div>

              {section.imageUrl && (
                <div className="w-full shrink-0 md:w-72">
                  <img
                    src={getMediaUrl(section.imageUrl)}
                    alt={section.title}
                    loading="lazy"
                    className="h-48 w-full rounded-xl object-cover shadow-sm"
                  />
                </div>
              )}
            </div>

            {/* Section Type Specific Structured Items */}
            {section.type === 'schedule' && section.items?.length > 0 && (
              <div className="mt-6 space-y-3">
                {section.items.map((slot, idx) => (
                  <div
                    key={idx}
                    className="flex flex-col gap-2 rounded-xl border border-slate-200/70 p-4 sm:flex-row sm:items-center sm:gap-5"
                  >
                    <span
                      className="inline-block shrink-0 rounded-lg px-3 py-1 text-xs font-bold text-white"
                      style={{ backgroundColor: primaryColor }}
                    >
                      {slot.time || 'TBA'}
                    </span>
                    <div className="flex-1">
                      <h3 className="font-semibold">{slot.title}</h3>
                      {slot.speaker && <p className="text-xs opacity-75">By {slot.speaker}</p>}
                      {slot.description && (
                        <p className="mt-1 text-sm opacity-80">{slot.description}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {section.type === 'speakers' && section.items?.length > 0 && (
              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {section.items.map((sp, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-200/70 p-4"
                  >
                    <div className="flex items-center gap-3">
                      {sp.photoUrl ? (
                        <img
                          src={getMediaUrl(sp.photoUrl)}
                          alt={sp.name}
                          className="h-12 w-12 rounded-full object-cover"
                        />
                      ) : (
                        <div
                          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
                          style={{ backgroundColor: primaryColor }}
                        >
                          {sp.name?.charAt(0)?.toUpperCase() || 'S'}
                        </div>
                      )}
                      <div>
                        <h3 className="font-bold">{sp.name}</h3>
                        <p className="text-xs opacity-75">{sp.role}</p>
                      </div>
                    </div>
                    {sp.bio && <p className="mt-3 text-xs leading-relaxed opacity-80">{sp.bio}</p>}
                  </div>
                ))}
              </div>
            )}

            {section.type === 'sponsors' && section.items?.length > 0 && (
              <div className="mt-6 grid gap-4 sm:grid-cols-2 md:grid-cols-3">
                {section.items.map((sp, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between rounded-xl border border-slate-200/70 p-4"
                  >
                    <div className="flex items-center gap-3">
                      {sp.logoUrl && (
                        <img
                          src={getMediaUrl(sp.logoUrl)}
                          alt={sp.name}
                          className="h-10 w-10 rounded-lg object-contain"
                        />
                      )}
                      <div>
                        <h3 className="font-semibold">{sp.name}</h3>
                        <p className="text-xs opacity-75">{sp.tier || 'Partner'}</p>
                      </div>
                    </div>
                    {sp.website && (
                      <a
                        href={sp.website}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-semibold underline"
                        style={{ color: accentColor }}
                      >
                        Visit
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}

            {section.type === 'faq' && section.items?.length > 0 && (
              <div className="mt-6 space-y-3">
                {section.items.map((faq, idx) => (
                  <div key={idx} className="rounded-xl border border-slate-200/70 p-4">
                    <h3 className="flex items-center gap-2 font-semibold">
                      <HelpCircle className="h-4 w-4 shrink-0" style={{ color: accentColor }} />
                      {faq.question}
                    </h3>
                    <p className="mt-1.5 pl-6 text-sm opacity-80">{faq.answer}</p>
                  </div>
                ))}
              </div>
            )}

            {(section.type === 'venue' || section.type === 'contact') &&
              section.items?.length > 0 && (
                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  {section.items.map((info, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-3 rounded-xl border border-slate-200/70 p-3.5"
                    >
                      {section.type === 'venue' ? (
                        <MapPin className="h-4 w-4 shrink-0" style={{ color: accentColor }} />
                      ) : /email/i.test(info.label) ? (
                        <Mail className="h-4 w-4 shrink-0" style={{ color: accentColor }} />
                      ) : /phone/i.test(info.label) ? (
                        <Phone className="h-4 w-4 shrink-0" style={{ color: accentColor }} />
                      ) : (
                        <Globe className="h-4 w-4 shrink-0" style={{ color: accentColor }} />
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-semibold uppercase opacity-60">{info.label}</p>
                        <p className="truncate text-sm font-medium">{info.value || '—'}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
          </section>
        ))}

        {/* Event Photos Gallery */}
        {Array.isArray(event?.images) && event.images.length > 0 && (
          <section
            style={{ backgroundColor: surfaceColor }}
            className="rounded-2xl border border-slate-200/80 p-6 shadow-sm sm:p-8"
          >
            <span
              className="text-xs font-bold uppercase tracking-wider"
              style={{ color: accentColor }}
            >
              Gallery
            </span>
            <h2 className="mt-1 text-2xl font-bold" style={{ color: primaryColor }}>
              Event Photos
            </h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {event.images.map((img, idx) => (
                <div
                  key={img.publicId || img.imageUrl || idx}
                  className="overflow-hidden rounded-xl border border-slate-200/70 bg-slate-50"
                >
                  <img
                    src={getMediaUrl(img.imageUrl)}
                    alt={`${event?.title || 'Event'} photo ${idx + 1}`}
                    loading="lazy"
                    className="h-48 w-full object-cover"
                  />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Ticket & Registration Section */}
        {registrationSlot && (
          <section id="event-registration-section">{registrationSlot}</section>
        )}
      </main>

      <footer className="border-t border-slate-200/70 py-8 text-center text-xs opacity-70">
        <p>
          Hosted by <strong>{event?.organization?.name || event?.organizerName}</strong> • Powered by
          EventHub
        </p>
      </footer>
    </div>
  );
}
