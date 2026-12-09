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
          <h1 className="text-2xl font-bold text-slate-900">My Events</h1>
          <p className="mt-1 text-sm text-slate-500">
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
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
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
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                statusFilter === status
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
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
          <p className="text-sm text-rose-600">{error}</p>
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
            <div key={ev._id} className="card flex flex-col overflow-hidden">
              <div className="relative h-40 bg-gradient-to-br from-indigo-600 to-sky-500">
                {ev.bannerUrl && (
                  <img
                    src={getMediaUrl(ev.bannerUrl)}
                    alt={ev.title}
                    className="h-full w-full object-cover"
                  />
                )}
                <div className="absolute right-3 top-3">
                  <StatusBadge status={ev.status} />
                </div>
              </div>

              <div className="flex flex-1 flex-col p-5">
                <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                  {ev.category} • {ev.eventType}
                </span>
                <h3 className="mt-1 line-clamp-1 text-lg font-bold text-slate-900">{ev.title}</h3>
                <p className="mt-1 line-clamp-2 text-sm text-slate-500">{ev.description}</p>

                <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                  <div className="flex items-center gap-2">
                    <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
                    <span>
                      {formatDate(ev.eventDate)} • {ev.startTime} - {ev.endTime}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                    <span className="truncate">{ev.venue}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Users className="h-3.5 w-3.5 text-slate-400" />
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
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  )}

                  <button
                    type="button"
                    onClick={() => setDeleteTarget(ev)}
                    className="rounded-lg border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"
                    title="Delete event"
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
