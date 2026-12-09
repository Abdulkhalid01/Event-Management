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
    <div className="min-h-screen bg-slate-950 text-white">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600">
            <Sparkles className="h-5 w-5" />
          </div>
          <span className="text-lg font-bold tracking-tight">EventHub</span>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/admin/login"
            className="hidden items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white sm:inline-flex"
          >
            <ShieldCheck className="h-4 w-4" />
            Admin
          </Link>
          {isAuthenticated ? (
            <Link to="/dashboard" className="btn-primary">
              Go to Dashboard
              <ArrowRight className="h-4 w-4" />
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-200 hover:bg-slate-800"
              >
                Sign In
              </Link>
              <Link to="/signup" className="btn-primary">
                Get Started
              </Link>
            </>
          )}
        </div>
      </nav>

      <main className="mx-auto max-w-6xl px-6 pb-20 pt-14 text-center sm:pt-24">
        <span className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-4 py-1.5 text-xs font-semibold text-indigo-300">
          Built for Organizations & Communities
        </span>

        <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-extrabold tracking-tight sm:text-6xl">
          Launch Event Landing Pages & Registrations Without Code
        </h1>

        <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
          Create branded event pages, build custom registration forms, manage free ticket passes
          with real-time capacity protection, and export attendee data effortlessly.
        </p>

        <div className="mt-9 flex flex-wrap justify-center gap-4">
          <Link to={isAuthenticated ? '/dashboard' : '/signup'} className="btn-primary px-6 py-3 text-base">
            {isAuthenticated ? 'Open Organizer Dashboard' : 'Register Your Organization'}
            <ArrowRight className="h-4 w-4" />
          </Link>
          {!isAuthenticated && (
            <Link
              to="/login"
              className="rounded-lg border border-slate-700 bg-slate-900 px-6 py-3 text-base font-semibold text-slate-200 hover:bg-slate-800"
            >
              Organization Login
            </Link>
          )}
        </div>

        <div className="mt-20 grid gap-6 text-left sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-600/20 text-indigo-400">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-base font-bold text-white">{feat.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{feat.description}</p>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
