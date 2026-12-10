import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarDays,
  ExternalLink,
  MapPin,
  PlusCircle,
  Search,
  Settings2,
  Trash2,
  Users,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { deleteEvent, fetchEvents } from '../../services/eventService';
import { getErrorMessage } from '../../services/api';
import { LoadingState } from '../../components/LoadingState';
import { EmptyState } from '../../components/EmptyState';
import { StatusBadge } from '../../components/StatusBadge';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { formatDate } from '../../utils/formatters';
import { getMediaUrl } from '../../utils/media';

const STATUS_FILTERS = ['All', 'Draft', 'Published', 'Unpublished', 'Cancelled'];

export function EventListPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadEvents = async () => {
    setLoading(true);
    setError('');
    try {
      const list = await fetchEvents({ status: statusFilter, search });
      setEvents(list);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load events.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadEvents();
    }, 200);
    return () => clearTimeout(timer);
  }, [statusFilter, search]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteEvent(deleteTarget._id);
      toast.success(`"${deleteTarget.title}" deleted.`);
      setEvents((prev) => prev.filter((e) => e._id !== deleteTarget._id));
      setDeleteTarget(null);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete event.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#14213D]">My Events</h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Manage event details, landing pages, forms, tickets, and participants.
          </p>
        </div>
        <Link to="/events/new" className="btn-primary">
          <PlusCircle className="h-4 w-4" />
          Create Event
        </Link>
      </div>

      {/* Filters */}
      <div className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search events by name..."
            className="input-base pl-9"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {STATUS_FILTERS.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                statusFilter === status
                  ? 'bg-[#14213D] text-white'
                  : 'border border-slate-200 bg-white text-[#64748B] hover:bg-slate-50 hover:text-[#1E293B]'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <LoadingState message="Loading your events..." />
      ) : error ? (
        <div className="card p-6 text-center">
          <p className="text-sm font-medium text-[#DC2626]">{error}</p>
          <button type="button" onClick={loadEvents} className="btn-secondary mt-3">
            Retry
          </button>
        </div>
      ) : events.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="No events found"
          description={
            search || statusFilter !== 'All'
              ? 'Try adjusting your search or status filter.'
              : 'Create your first event to start building a custom landing page and registration form.'
          }
          action={
            <Link to="/events/new" className="btn-primary">
              Create Your First Event
            </Link>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {events.map((ev) => (
            <div key={ev._id} className="card flex flex-col overflow-hidden transition-shadow hover:shadow-md">
              <div className="relative h-40 bg-[#14213D]">
                {ev.bannerUrl ? (
                  <img
                    src={getMediaUrl(ev.bannerUrl)}
                    alt={ev.title}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-white/25">
                    <CalendarDays className="h-12 w-12" />
                  </div>
                )}
                <div className="absolute right-3 top-3">
                  <StatusBadge status={ev.status} />
                </div>
              </div>

              <div className="flex flex-1 flex-col p-5">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
                  {ev.category} • {ev.eventType}
                </span>
                <h3 className="mt-1 line-clamp-1 text-lg font-bold text-[#1E293B]">{ev.title}</h3>
                <p className="mt-1 line-clamp-2 text-sm text-[#64748B]">{ev.description}</p>

                <div className="mt-4 space-y-1.5 text-xs text-[#64748B]">
                  <div className="flex items-center gap-2">
                    <CalendarDays className="h-3.5 w-3.5 shrink-0 text-[#64748B]" />
                    <span>
                      {formatDate(ev.eventDate)} • {ev.startTime} - {ev.endTime}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[#64748B]" />
                    <span className="truncate">{ev.venue}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Users className="h-3.5 w-3.5 shrink-0 text-[#64748B]" />
                    <span>
                      {ev.totalRegistrations} / {ev.maxRegistrations} registered
                    </span>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-100 pt-4">
                  <Link
                    to={`/events/${ev._id}/manage`}
                    className="btn-primary flex-1 py-2 text-xs"
                  >
                    <Settings2 className="h-3.5 w-3.5" />
                    Manage Event
                  </Link>

                  {ev.status === 'Published' && (
                    <Link
                      to={`/event/${ev.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-secondary py-2 px-3 text-xs"
                      title="View Public Landing Page"
                      aria-label={`View public page for ${ev.title}`}
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  )}

                  <button
                    type="button"
                    onClick={() => setDeleteTarget(ev)}
                    className="rounded-lg border border-red-200 p-2 text-[#DC2626] transition-colors hover:bg-red-50"
                    title="Delete event"
                    aria-label={`Delete ${ev.title}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Event"
        message={`Are you sure you want to permanently delete "${deleteTarget?.title}" and all associated registrations? This action cannot be undone.`}
        confirmLabel="Delete Event"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
