import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck2,
  FormInput,
  LayoutTemplate,
  ShieldCheck,
  Sparkles,
  Ticket,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function LandingHomePage() {
  const { isAuthenticated } = useAuth();

  const features = [
    {
      icon: LayoutTemplate,
      title: 'No-Code Landing Page Builder',
      description:
        'Customize headings, sections, speakers, schedules, colors, and fonts with instant live preview.',
    },
    {
      icon: FormInput,
      title: 'Dynamic Registration Forms',
      description:
        'Add short text, dropdowns, radio buttons, checkboxes, and dates with automatic validation.',
    },
    {
      icon: Ticket,
      title: 'Atomic Ticket Capacity',
      description:
        'Configure free ticket categories, registration windows, and race-condition-safe seat limits.',
    },
    {
      icon: CalendarCheck2,
      title: 'Participant Management & CSV',
      description:
        'Search attendees, inspect custom answers, view analytics, and export registrations in one click.',
    },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#1E293B]">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <nav
          className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6"
          aria-label="Primary navigation"
        >
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#14213D] text-white shadow-sm">
              <Sparkles className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight text-[#14213D]">EventHub</span>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/admin/login"
              className="hidden items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-[#64748B] transition-colors hover:bg-slate-100 hover:text-[#1E293B] sm:inline-flex"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Admin</span>
            </Link>
            {isAuthenticated ? (
              <Link to="/dashboard" className="btn-blue py-2 px-3.5 text-xs sm:text-sm">
                <span>Go to Dashboard</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-lg px-3 py-2 text-xs font-semibold text-[#1E293B] transition-colors hover:bg-slate-100 sm:px-4 sm:text-sm"
                >
                  Sign In
                </Link>
                <Link to="/signup" className="btn-blue py-2 px-3.5 text-xs sm:px-4 sm:text-sm">
                  Get Started
                </Link>
              </>
            )}
          </div>
        </nav>
      </header>

      {/* Hero Section */}
      <main className="flex-1">
        <section className="border-b border-slate-200 bg-[#14213D] text-white">
          <div className="mx-auto max-w-6xl px-4 py-16 text-center sm:px-6 sm:py-24">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-xs font-semibold text-blue-200">
              Built for Organizations & Communities
            </span>

            <h1 className="mx-auto mt-6 max-w-3xl text-3xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Launch Event Landing Pages & Registrations Without Code
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Create branded event pages, build custom registration forms, manage free ticket passes
              with real-time capacity protection, and export attendee data effortlessly.
            </p>

            <div className="mt-9 flex flex-wrap justify-center gap-4">
              <Link
                to={isAuthenticated ? '/dashboard' : '/signup'}
                className="btn-blue px-6 py-3 text-base"
              >
                <span>{isAuthenticated ? 'Open Organizer Dashboard' : 'Register Your Organization'}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              {!isAuthenticated && (
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center rounded-lg border border-white/25 bg-white/10 px-6 py-3 text-base font-semibold text-white transition-colors hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                >
                  Organization Login
                </Link>
              )}
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="mb-10 text-center">
            <h2 className="text-2xl font-bold tracking-tight text-[#14213D] sm:text-3xl">
              Everything You Need to Host Successful Events
            </h2>
            <p className="mx-auto mt-2 max-w-2xl text-sm text-[#64748B] sm:text-base">
              Purpose-built tools for organizers to design, publish, and manage events end-to-end.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="card p-6 transition-shadow hover:shadow-md"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-[#1E293B]">{feat.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#64748B]">{feat.description}</p>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white px-4 py-6 text-xs text-[#64748B] sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 sm:flex-row">
          <div className="flex items-center gap-2 font-semibold text-[#14213D]">
            <Sparkles className="h-4 w-4 text-[#2563EB]" />
            <span>EventHub Platform</span>
          </div>
          <p>© {new Date().getFullYear()} EventHub. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <Link to="/login" className="hover:text-[#1E293B]">
              Organization Login
            </Link>
            <Link to="/signup" className="hover:text-[#1E293B]">
              Sign Up
            </Link>
            <Link to="/admin/login" className="hover:text-[#1E293B]">
              Admin Portal
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
