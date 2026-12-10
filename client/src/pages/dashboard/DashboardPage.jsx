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
        <p className="text-sm font-medium text-[#DC2626]">{error}</p>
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
      color: 'bg-[#EFF6FF] text-[#2563EB]',
    },
    {
      label: 'Active (Published) Events',
      value: summary.activeEvents ?? 0,
      icon: CalendarCheck2,
      color: 'bg-green-50 text-[#16A34A]',
    },
    {
      label: 'Total Registrations',
      value: summary.totalRegistrations ?? 0,
      icon: Users,
      color: 'bg-slate-100 text-[#14213D]',
    },
    {
      label: 'Upcoming Events',
      value: summary.upcomingEventsCount ?? 0,
      icon: CalendarClock,
      color: 'bg-[#EFF6FF] text-[#2563EB]',
    },
    {
      label: 'Past Events',
      value: summary.pastEventsCount ?? 0,
      icon: History,
      color: 'bg-slate-100 text-[#64748B]',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-[#14213D]">Organization Dashboard</h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Real-time overview of your events, capacity, and attendee registrations.
        </p>
      </div>

      {/* Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="card p-5 transition-shadow hover:shadow-md">
              <div className="flex items-center justify-between">
                <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${card.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-4 text-2xl font-bold text-[#14213D]">{card.value}</p>
              <p className="mt-0.5 text-xs font-medium text-[#64748B]">{card.label}</p>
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
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
              <Building2 className="h-7 w-7" />
            </div>
          )}
          <div className="min-w-0">
            <h2 className="truncate text-base font-semibold text-[#1E293B]">{organization?.name}</h2>
            <p className="truncate text-sm text-[#64748B]">
              {organization?.email} • {organization?.phone}
            </p>
            {organization?.description && (
              <p className="mt-1 line-clamp-1 text-xs text-[#64748B]">{organization.description}</p>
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
            <h2 className="text-base font-semibold text-[#14213D]">Upcoming Events</h2>
            <Link to="/events" className="text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8]">
              View all
            </Link>
          </div>
          {stats?.upcomingEvents?.length > 0 ? (
            <div className="space-y-3">
              {stats.upcomingEvents.map((ev) => (
                <Link
                  key={ev._id}
                  to={`/events/${ev._id}/manage`}
                  className="flex items-center justify-between rounded-lg border border-slate-200 p-3.5 transition-colors hover:border-[#2563EB]/50 hover:bg-[#EFF6FF]/40"
                >
                  <div className="min-w-0 pr-3">
                    <p className="truncate text-sm font-semibold text-[#1E293B]">{ev.title}</p>
                    <p className="mt-0.5 text-xs text-[#64748B]">
                      {formatDate(ev.eventDate)} • {ev.startTime} • {ev.totalRegistrations}/
                      {ev.maxRegistrations} seats
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={ev.status} />
                    <ArrowRight className="h-4 w-4 text-[#64748B]" />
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
            <h2 className="text-base font-semibold text-[#14213D]">Past Events</h2>
            <Link to="/events" className="text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8]">
              View all
            </Link>
          </div>
          {stats?.pastEvents?.length > 0 ? (
            <div className="space-y-3">
              {stats.pastEvents.map((ev) => (
                <Link
                  key={ev._id}
                  to={`/events/${ev._id}/manage`}
                  className="flex items-center justify-between rounded-lg border border-slate-200 p-3.5 transition-colors hover:border-slate-300 hover:bg-slate-50"
                >
                  <div className="min-w-0 pr-3">
                    <p className="truncate text-sm font-semibold text-[#1E293B]">{ev.title}</p>
                    <p className="mt-0.5 text-xs text-[#64748B]">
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
          <h2 className="text-base font-semibold text-[#14213D]">Recent Participant Registrations</h2>
        </div>

        {stats?.recentRegistrations?.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-[#64748B]">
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
                  <tr key={reg._id} className="hover:bg-slate-50/80">
                    <td className="py-3 pr-4 font-mono text-xs font-semibold text-[#2563EB]">
                      {reg.registrationId}
                    </td>
                    <td className="py-3 pr-4">
                      <p className="font-medium text-[#1E293B]">{reg.participantName}</p>
                      <p className="text-xs text-[#64748B]">{reg.participantEmail}</p>
                    </td>
                    <td className="py-3 pr-4 text-[#1E293B]">
                      {reg.eventId?._id ? (
                        <Link
                          to={`/events/${reg.eventId._id}/manage`}
                          className="font-medium text-[#1E293B] hover:text-[#2563EB]"
                        >
                          {reg.eventId.title}
                        </Link>
                      ) : (
                        'Event'
                      )}
                    </td>
                    <td className="py-3 pr-4 text-[#64748B]">{reg.ticketCategoryName}</td>
                    <td className="py-3 pr-4 text-xs text-[#64748B]">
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
