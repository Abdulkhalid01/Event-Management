import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CalendarCheck2,
  CalendarClock,
  CalendarDays,
  History,
  PlusCircle,
  Users,
} from 'lucide-react';
import { fetchDashboardStats } from '../../services/authService';
import { getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { LoadingState } from '../../components/LoadingState';
import { EmptyState } from '../../components/EmptyState';
import { StatusBadge } from '../../components/StatusBadge';
import { formatDate, formatDateTime } from '../../utils/formatters';
import { getMediaUrl } from '../../utils/media';

export function DashboardPage() {
  const { organization } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadStats = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchDashboardStats();
      setStats(data);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load dashboard statistics.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  if (loading) {
    return <LoadingState message="Loading organization dashboard..." />;
  }

  if (error) {
    return (
      <div className="card p-6 text-center">
        <p className="text-sm font-medium text-rose-600">{error}</p>
        <button type="button" onClick={loadStats} className="btn-secondary mt-4">
          Retry
        </button>
      </div>
    );
  }

  const summary = stats?.summary || {};
  const statCards = [
    {
      label: 'Total Events Created',
      value: summary.totalEvents ?? 0,
      icon: CalendarDays,
      color: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Active (Published) Events',
      value: summary.activeEvents ?? 0,
      icon: CalendarCheck2,
      color: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Total Registrations',
      value: summary.totalRegistrations ?? 0,
      icon: Users,
      color: 'bg-sky-50 text-sky-600',
    },
    {
      label: 'Upcoming Events',
      value: summary.upcomingEventsCount ?? 0,
      icon: CalendarClock,
      color: 'bg-amber-50 text-amber-600',
    },
    {
      label: 'Past Events',
      value: summary.pastEventsCount ?? 0,
      icon: History,
      color: 'bg-slate-100 text-slate-600',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header + Quick Create */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Organization Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">
            Real-time overview of your events, capacity, and attendee registrations.
          </p>
        </div>
        <Link to="/events/new" className="btn-primary">
          <PlusCircle className="h-4 w-4" />
          Quick Create Event
        </Link>
      </div>

      {/* Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="card p-5">
              <div className="flex items-center justify-between">
                <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${card.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-4 text-2xl font-bold text-slate-900">{card.value}</p>
              <p className="mt-0.5 text-xs font-medium text-slate-500">{card.label}</p>
            </div>
          );
        })}
      </div>

      {/* Organization Profile Card */}
      <div className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          {organization?.logoUrl ? (
            <img
              src={getMediaUrl(organization.logoUrl)}
              alt={organization.name}
              className="h-14 w-14 rounded-xl border border-slate-200 object-cover"
            />
          ) : (
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Building2 className="h-7 w-7" />
            </div>
          )}
          <div>
            <h2 className="text-base font-semibold text-slate-900">{organization?.name}</h2>
            <p className="text-sm text-slate-500">
              {organization?.email} • {organization?.phone}
            </p>
            {organization?.description && (
              <p className="mt-1 line-clamp-1 text-xs text-slate-500">{organization.description}</p>
            )}
          </div>
        </div>
        <Link to="/profile" className="btn-secondary shrink-0">
          Edit Profile
        </Link>
      </div>

      {/* Upcoming & Past Events */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Upcoming Events</h2>
            <Link to="/events" className="text-xs font-semibold text-indigo-600 hover:text-indigo-500">
              View all
            </Link>
          </div>
          {stats?.upcomingEvents?.length > 0 ? (
            <div className="space-y-3">
              {stats.upcomingEvents.map((ev) => (
                <Link
                  key={ev._id}
                  to={`/events/${ev._id}/manage`}
                  className="flex items-center justify-between rounded-lg border border-slate-200 p-3.5 transition hover:border-indigo-300 hover:bg-indigo-50/30"
                >
                  <div className="min-w-0 pr-3">
                    <p className="truncate text-sm font-semibold text-slate-900">{ev.title}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {formatDate(ev.eventDate)} • {ev.startTime} • {ev.totalRegistrations}/
                      {ev.maxRegistrations} seats
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={ev.status} />
                    <ArrowRight className="h-4 w-4 text-slate-400" />
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={CalendarClock}
              title="No upcoming events"
              description="Create a new event to start customizing your landing page and collecting registrations."
              action={
                <Link to="/events/new" className="btn-primary text-xs">
                  Create Event
                </Link>
              }
            />
          )}
        </div>

        <div className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Past Events</h2>
            <Link to="/events" className="text-xs font-semibold text-indigo-600 hover:text-indigo-500">
              View all
            </Link>
          </div>
          {stats?.pastEvents?.length > 0 ? (
            <div className="space-y-3">
              {stats.pastEvents.map((ev) => (
                <Link
                  key={ev._id}
                  to={`/events/${ev._id}/manage`}
                  className="flex items-center justify-between rounded-lg border border-slate-200 p-3.5 transition hover:border-slate-300 hover:bg-slate-50"
                >
                  <div className="min-w-0 pr-3">
                    <p className="truncate text-sm font-semibold text-slate-900">{ev.title}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {formatDate(ev.eventDate)} • {ev.totalRegistrations} attendee(s)
                    </p>
                  </div>
                  <StatusBadge status={ev.status} />
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={History}
              title="No past events yet"
              description="Completed events will appear here after their scheduled date."
            />
          )}
        </div>
      </div>

      {/* Recent Participant Registrations */}
      <div className="card p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">Recent Participant Registrations</h2>
        </div>

        {stats?.recentRegistrations?.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="pb-3 pr-4">Registration ID</th>
                  <th className="pb-3 pr-4">Participant</th>
                  <th className="pb-3 pr-4">Event</th>
                  <th className="pb-3 pr-4">Ticket</th>
                  <th className="pb-3 pr-4">Date</th>
                  <th className="pb-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {stats.recentRegistrations.map((reg) => (
                  <tr key={reg._id} className="hover:bg-slate-50">
                    <td className="py-3 pr-4 font-mono text-xs font-semibold text-indigo-600">
                      {reg.registrationId}
                    </td>
                    <td className="py-3 pr-4">
                      <p className="font-medium text-slate-900">{reg.participantName}</p>
                      <p className="text-xs text-slate-500">{reg.participantEmail}</p>
                    </td>
                    <td className="py-3 pr-4 text-slate-700">
                      {reg.eventId?._id ? (
                        <Link
                          to={`/events/${reg.eventId._id}/manage`}
                          className="font-medium text-slate-900 hover:text-indigo-600"
                        >
                          {reg.eventId.title}
                        </Link>
                      ) : (
                        'Event'
                      )}
                    </td>
                    <td className="py-3 pr-4 text-slate-600">{reg.ticketCategoryName}</td>
                    <td className="py-3 pr-4 text-xs text-slate-500">
                      {formatDateTime(reg.registeredAt)}
                    </td>
                    <td className="py-3">
                      <StatusBadge status={reg.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon={Users}
            title="No registrations yet"
            description="Once visitors register for your published events, recent attendees will show up here."
          />
        )}
      </div>
    </div>
  );
}
