import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Ban,
  CheckCircle2,
  ClipboardCopy,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  Globe,
  LayoutTemplate,
  Lock,
  LockOpen,
  Search,
  Ticket,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import toast from 'react-hot-toast';
import {
  cancelEvent,
  closeEventRegistrations,
  deleteEvent,
  downloadRegistrationsCsv,
  fetchEventById,
  fetchEventRegistrations,
  fetchEventStats,
  fetchRegistrationDetail,
  publishEvent,
  reopenEventRegistrations,
  unpublishEvent,
} from '../../services/eventService';
import { getErrorMessage } from '../../services/api';
import { LoadingState } from '../../components/LoadingState';
import { EmptyState } from '../../components/EmptyState';
import { StatusBadge } from '../../components/StatusBadge';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { formatDate, formatDateTime } from '../../utils/formatters';

export function EventManagePage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [stats, setStats] = useState(null);
  const [registrations, setRegistrations] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [regLoading, setRegLoading] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);

  // Filters
  const [search, setSearch] = useState('');
  const [ticketFilter, setTicketFilter] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);

  // Dialogs
  const [confirmState, setConfirmState] = useState(null);
  const [selectedParticipant, setSelectedParticipant] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadCore = useCallback(async () => {
    setLoading(true);
    try {
      const [ev, st] = await Promise.all([fetchEventById(id), fetchEventStats(id)]);
      setEvent(ev);
      setStats(st);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load event dashboard.'));
      navigate('/events');
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  const loadRegistrations = useCallback(async () => {
    setRegLoading(true);
    try {
      const res = await fetchEventRegistrations(id, {
        page,
        limit: 10,
        search,
        ticketCategoryId: ticketFilter,
        startDate,
        endDate,
      });
      setRegistrations(res.items);
      setPagination(res.pagination);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load participants.'));
    } finally {
      setRegLoading(false);
    }
  }, [id, page, search, ticketFilter, startDate, endDate]);

  useEffect(() => {
    loadCore();
  }, [loadCore]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadRegistrations();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadRegistrations]);

  const runAction = async (fn, successMsg) => {
    setActionBusy(true);
    try {
      await fn();
      toast.success(successMsg);
      await loadCore();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Action failed.'));
    } finally {
      setActionBusy(false);
      setConfirmState(null);
    }
  };

  const handleCopyPublicUrl = () => {
    const url = `${window.location.origin}/event/${event.slug}`;
    navigator.clipboard.writeText(url);
    toast.success('Public event link copied!');
  };

  const handleViewDetail = async (regId) => {
    setDetailLoading(true);
    try {
      const detail = await fetchRegistrationDetail(id, regId);
      setSelectedParticipant(detail);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load participant details.'));
    } finally {
      setDetailLoading(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      await downloadRegistrationsCsv(id, {
        search,
        ticketCategoryId: ticketFilter,
        startDate,
        endDate,
      });
      toast.success('CSV exported!');
    } catch (err) {
      toast.error(getErrorMessage(err, 'CSV export failed.'));
    }
  };

  if (loading) return <LoadingState message="Loading event management dashboard..." />;
  if (!event || !stats) return null;

  const publicUrlPath = `/event/${event.slug}`;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3">
          <Link
            to="/events"
            className="mt-1 rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold text-slate-900">{event.title}</h1>
              <StatusBadge status={event.status} />
              {!event.registrationsOpen && event.status === 'Published' && (
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                  Registrations Closed
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-slate-500">
              {formatDate(event.eventDate)} • {event.startTime} - {event.endTime} • {event.venue}
            </p>
          </div>
        </div>

        {/* Status & Publish Actions */}
        <div className="flex flex-wrap gap-2">
          {event.status === 'Published' && (
            <>
              <button type="button" onClick={handleCopyPublicUrl} className="btn-secondary text-xs">
                <ClipboardCopy className="h-3.5 w-3.5" />
                Copy Link
              </button>
              <Link to={publicUrlPath} target="_blank" rel="noreferrer" className="btn-secondary text-xs">
                <ExternalLink className="h-3.5 w-3.5" />
                Public Page
              </Link>
              <button
                type="button"
                disabled={actionBusy}
                onClick={() =>
                  runAction(() => unpublishEvent(id), 'Event unpublished (no longer public).')
                }
                className="btn-secondary text-xs"
              >
                Unpublish
              </button>
              {event.registrationsOpen ? (
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() =>
                    runAction(() => closeEventRegistrations(id), 'Registrations closed.')
                  }
                  className="btn-secondary text-xs"
                >
                  <Lock className="h-3.5 w-3.5" />
                  Close Registrations
                </button>
              ) : (
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() =>
                    runAction(() => reopenEventRegistrations(id), 'Registrations reopened!')
                  }
                  className="btn-secondary text-xs"
                >
                  <LockOpen className="h-3.5 w-3.5" />
                  Reopen Registrations
                </button>
              )}
            </>
          )}

          {event.status !== 'Published' && event.status !== 'Cancelled' && (
            <button
              type="button"
              disabled={actionBusy}
              onClick={() => runAction(() => publishEvent(id), 'Event published and live!')}
              className="btn-primary text-xs"
            >
              <Globe className="h-3.5 w-3.5" />
              Publish Event
            </button>
          )}

          {event.status !== 'Cancelled' && (
            <button
              type="button"
              onClick={() =>
                setConfirmState({
                  title: 'Cancel Event',
                  message: 'Cancelling will close registrations and mark the event as Cancelled.',
                  confirmLabel: 'Cancel Event',
                  onConfirm: () => runAction(() => cancelEvent(id), 'Event cancelled.'),
                })
              }
              className="btn-secondary border-amber-300 text-amber-700 hover:bg-amber-50 text-xs"
            >
              <Ban className="h-3.5 w-3.5" />
              Cancel
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              setConfirmState({
                title: 'Delete Event',
                message:
                  'Permanently delete this event and all participant registrations? This cannot be undone.',
                confirmLabel: 'Delete Permanently',
                onConfirm: async () => {
                  setActionBusy(true);
                  try {
                    await deleteEvent(id);
                    toast.success('Event deleted.');
                    navigate('/events');
                  } catch (err) {
                    toast.error(getErrorMessage(err, 'Delete failed.'));
                    setActionBusy(false);
                  }
                },
              })
            }
            className="btn-danger text-xs"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </button>
        </div>
      </div>

      {/* Builder & Edit Shortcuts */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          to={`/events/${id}/edit`}
          className="card flex items-center gap-3 p-4 transition hover:border-indigo-300 hover:bg-indigo-50/30"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
            <Edit3 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">Edit Event Details</p>
            <p className="text-xs text-slate-500">Info, date, venue, media</p>
          </div>
        </Link>

        <Link
          to={`/events/${id}/landing-page`}
          className="card flex items-center gap-3 p-4 transition hover:border-indigo-300 hover:bg-indigo-50/30"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <LayoutTemplate className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">Landing Page Builder</p>
            <p className="text-xs text-slate-500">Sections, colors, preview</p>
          </div>
        </Link>

        <Link
          to={`/events/${id}/form-builder`}
          className="card flex items-center gap-3 p-4 transition hover:border-indigo-300 hover:bg-indigo-50/30"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
            <FileSpreadsheet className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">Registration Form</p>
            <p className="text-xs text-slate-500">
              {event.registrationFormSchema?.length || 0} custom field(s)
            </p>
          </div>
        </Link>

        <Link
          to={`/events/${id}/tickets`}
          className="card flex items-center gap-3 p-4 transition hover:border-indigo-300 hover:bg-indigo-50/30"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
            <Ticket className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">Ticket Categories</p>
            <p className="text-xs text-slate-500">
              {event.ticketCategories?.length || 0} tier(s) configured
            </p>
          </div>
        </Link>
      </div>

      {/* Stats + Ticket Category Chart */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <div className="grid grid-cols-2 gap-4">
            <div className="card p-5">
              <p className="text-xs font-medium text-slate-500">Total Registrations</p>
              <p className="mt-2 text-3xl font-bold text-indigo-600">{stats.totalRegistrations}</p>
            </div>
            <div className="card p-5">
              <p className="text-xs font-medium text-slate-500">Remaining Seats</p>
              <p className="mt-2 text-3xl font-bold text-emerald-600">{stats.remainingSeats}</p>
            </div>
          </div>

          <div className="card p-5">
            <h3 className="mb-3 text-sm font-semibold text-slate-900">
              Ticket Category Breakdown
            </h3>
            <div className="space-y-3">
              {stats.categoryBreakdown.map((cat) => (
                <div key={cat._id}>
                  <div className="flex justify-between text-xs font-medium">
                    <span className="text-slate-800">{cat.name}</span>
                    <span className="text-slate-500">
                      {cat.soldCount} / {cat.quantity} ({cat.remaining} left)
                    </span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-indigo-600"
                      style={{
                        width: `${Math.min(100, Math.round((cat.soldCount / cat.quantity) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="card p-5 lg:col-span-7">
          <h3 className="mb-4 text-sm font-semibold text-slate-900">
            Registrations vs Capacity by Ticket Category
          </h3>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.categoryBreakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="soldCount" name="Registered" fill="#4F46E5" radius={[4, 4, 0, 0]} />
                <Bar dataKey="remaining" name="Remaining" fill="#CBD5E1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Participant Management */}
      <div className="card p-5">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Registered Participants ({pagination.total})
            </h2>
            <p className="text-xs text-slate-500">
              Search, filter, inspect dynamic responses, or export to CSV.
            </p>
          </div>
          <button type="button" onClick={handleExportCsv} className="btn-secondary text-xs">
            <Download className="h-4 w-4" />
            Export CSV
          </button>
        </div>

        {/* Search & Filters */}
        <div className="mb-5 grid gap-3 md:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
              placeholder="Search name, email, phone, ID..."
              className="input-base pl-9"
            />
          </div>

          <select
            value={ticketFilter}
            onChange={(e) => {
              setPage(1);
              setTicketFilter(e.target.value);
            }}
            className="input-base"
          >
            <option value="all">All Ticket Categories</option>
            {event.ticketCategories.map((cat) => (
              <option key={cat._id} value={cat._id}>
                {cat.name}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={startDate}
            onChange={(e) => {
              setPage(1);
              setStartDate(e.target.value);
            }}
            className="input-base"
            aria-label="Filter from registration date"
          />

          <input
            type="date"
            value={endDate}
            onChange={(e) => {
              setPage(1);
              setEndDate(e.target.value);
            }}
            className="input-base"
            aria-label="Filter to registration date"
          />
        </div>

        {regLoading ? (
          <LoadingState message="Loading participants..." />
        ) : registrations.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No participants found"
            description="No registrations match the current filters yet."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="pb-3 pr-4">Registration ID</th>
                    <th className="pb-3 pr-4">Name</th>
                    <th className="pb-3 pr-4">Email</th>
                    <th className="pb-3 pr-4">Phone</th>
                    <th className="pb-3 pr-4">Ticket</th>
                    <th className="pb-3 pr-4">Registered On</th>
                    <th className="pb-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {registrations.map((reg) => (
                    <tr key={reg._id} className="hover:bg-slate-50">
                      <td className="py-3 pr-4 font-mono text-xs font-semibold text-indigo-600">
                        {reg.registrationId}
                      </td>
                      <td className="py-3 pr-4 font-medium text-slate-900">
                        {reg.participantName}
                      </td>
                      <td className="py-3 pr-4 text-slate-600">{reg.participantEmail}</td>
                      <td className="py-3 pr-4 text-slate-600">{reg.participantPhone || '—'}</td>
                      <td className="py-3 pr-4">
                        <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700">
                          {reg.ticketCategoryName}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-500">
                        {formatDateTime(reg.registeredAt)}
                      </td>
                      <td className="py-3">
                        <button
                          type="button"
                          onClick={() => handleViewDetail(reg._id)}
                          disabled={detailLoading}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {pagination.totalPages > 1 && (
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-600">
                <span>
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                    className="btn-secondary py-1.5 px-3 text-xs"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={page >= pagination.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="btn-secondary py-1.5 px-3 text-xs"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Participant Details Modal */}
      {selectedParticipant && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="font-mono text-xs font-bold text-indigo-600">
                  {selectedParticipant.registrationId}
                </span>
                <h3 className="mt-0.5 text-lg font-bold text-slate-900">
                  {selectedParticipant.participantName}
                </h3>
                <p className="text-xs text-slate-500">
                  Registered {formatDateTime(selectedParticipant.registeredAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedParticipant(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div className="flex items-center justify-between rounded-lg bg-slate-50 p-3 text-sm">
                <span className="text-slate-500">Ticket Category</span>
                <span className="font-semibold text-slate-900">
                  {selectedParticipant.ticketCategoryName}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-slate-50 p-3 text-sm">
                <span className="text-slate-500">Status</span>
                <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                  {selectedParticipant.status}
                </span>
              </div>

              <h4 className="pt-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Form Responses
              </h4>
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                {(selectedParticipant.answers || []).map((ans) => (
                  <div key={ans.fieldId} className="p-3">
                    <p className="text-xs font-medium text-slate-500">{ans.label}</p>
                    <p className="mt-0.5 text-sm font-medium text-slate-900">
                      {Array.isArray(ans.value)
                        ? ans.value.join(', ') || '—'
                        : typeof ans.value === 'boolean'
                        ? ans.value
                          ? 'Yes'
                          : 'No'
                        : ans.value || '—'}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title || ''}
        message={confirmState?.message || ''}
        confirmLabel={confirmState?.confirmLabel || 'Confirm'}
        loading={actionBusy}
        onConfirm={confirmState?.onConfirm}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}
