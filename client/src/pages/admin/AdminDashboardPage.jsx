import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Ban,
  Building2,
  CalendarDays,
  CheckCircle2,
  LogOut,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  adminLogout,
  fetchAdminEvents,
  fetchAdminOrganizations,
  fetchAdminOverview,
  fetchCurrentAdmin,
  restoreAdminEvent,
  takeDownAdminEvent,
  toggleOrganizationStatus,
} from '../../services/adminService';
import { getErrorMessage } from '../../services/api';
import { LoadingState } from '../../components/LoadingState';
import { StatusBadge } from '../../components/StatusBadge';
import { formatDate } from '../../utils/formatters';

export function AdminDashboardPage() {
  const navigate = useNavigate();
  const [admin, setAdmin] = useState(null);
  const [overview, setOverview] = useState(null);
  const [organizations, setOrganizations] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('organizations');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const me = await fetchCurrentAdmin();
      setAdmin(me);
      const [ov, orgs, evs] = await Promise.all([
        fetchAdminOverview(),
        fetchAdminOrganizations(),
        fetchAdminEvents(),
      ]);
      setOverview(ov);
      setOrganizations(orgs);
      setEvents(evs);
    } catch {
      localStorage.removeItem('admin_token');
      navigate('/admin/login');
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleToggleOrg = async (org) => {
    try {
      await toggleOrganizationStatus(org._id, !org.isActive);
      toast.success(
        `${org.name} ${!org.isActive ? 'activated' : 'deactivated'}.`
      );
      await loadData();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update organization status.'));
    }
  };

  const handleTakeDown = async (ev) => {
    try {
      await takeDownAdminEvent(ev._id, 'Removed by platform administrator');
      toast.success(`"${ev.title}" taken down.`);
      await loadData();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to take down event.'));
    }
  };

  const handleRestore = async (ev) => {
    try {
      await restoreAdminEvent(ev._id);
      toast.success(`"${ev.title}" restored.`);
      await loadData();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to restore event.'));
    }
  };

  const handleLogout = async () => {
    await adminLogout().catch(() => {});
    localStorage.removeItem('admin_token');
    navigate('/admin/login');
  };

  if (loading) return <LoadingState fullScreen message="Loading Admin Console..." />;

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-slate-900 px-6 py-4 text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-6 w-6 text-amber-400" />
            <div>
              <h1 className="text-base font-bold">Platform Admin Console</h1>
              <p className="text-xs text-slate-400">{admin?.email}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-slate-700"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 p-6">
        {/* Overview */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="card p-5">
            <Building2 className="h-5 w-5 text-indigo-600" />
            <p className="mt-3 text-2xl font-bold">{overview?.totalOrganizations ?? 0}</p>
            <p className="text-xs text-slate-500">
              Organizations ({overview?.activeOrganizations ?? 0} active)
            </p>
          </div>
          <div className="card p-5">
            <CalendarDays className="h-5 w-5 text-sky-600" />
            <p className="mt-3 text-2xl font-bold">{overview?.totalEvents ?? 0}</p>
            <p className="text-xs text-slate-500">Total Platform Events</p>
          </div>
          <div className="card p-5">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            <p className="mt-3 text-2xl font-bold">{overview?.publishedEvents ?? 0}</p>
            <p className="text-xs text-slate-500">Published Live Events</p>
          </div>
          <div className="card p-5">
            <Users className="h-5 w-5 text-amber-600" />
            <p className="mt-3 text-2xl font-bold">{overview?.totalRegistrations ?? 0}</p>
            <p className="text-xs text-slate-500">Total Platform Registrations</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('organizations')}
            className={`rounded-lg px-4 py-2 text-sm font-semibold ${
              activeTab === 'organizations'
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-600 border border-slate-200'
            }`}
          >
            Organizations ({organizations.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('events')}
            className={`rounded-lg px-4 py-2 text-sm font-semibold ${
              activeTab === 'events'
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-600 border border-slate-200'
            }`}
          >
            All Events ({events.length})
          </button>
        </div>

        {activeTab === 'organizations' ? (
          <div className="card overflow-x-auto p-5">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
                  <th className="pb-3 pr-4">Organization</th>
                  <th className="pb-3 pr-4">Email</th>
                  <th className="pb-3 pr-4">Events</th>
                  <th className="pb-3 pr-4">Registrations</th>
                  <th className="pb-3 pr-4">Status</th>
                  <th className="pb-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {organizations.map((org) => (
                  <tr key={org._id}>
                    <td className="py-3 pr-4 font-semibold text-slate-900">{org.name}</td>
                    <td className="py-3 pr-4 text-slate-600">{org.email}</td>
                    <td className="py-3 pr-4">{org.eventCount}</td>
                    <td className="py-3 pr-4">{org.registrationCount}</td>
                    <td className="py-3 pr-4">
                      <StatusBadge status={org.isActive ? 'Active' : 'Inactive'} />
                    </td>
                    <td className="py-3">
                      <button
                        type="button"
                        onClick={() => handleToggleOrg(org)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                          org.isActive
                            ? 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                            : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        }`}
                      >
                        {org.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="card overflow-x-auto p-5">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
                  <th className="pb-3 pr-4">Event</th>
                  <th className="pb-3 pr-4">Organization</th>
                  <th className="pb-3 pr-4">Date</th>
                  <th className="pb-3 pr-4">Registrations</th>
                  <th className="pb-3 pr-4">Status</th>
                  <th className="pb-3">Moderation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {events.map((ev) => (
                  <tr key={ev._id}>
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-slate-900">{ev.title}</p>
                      <p className="font-mono text-xs text-slate-400">/event/{ev.slug}</p>
                    </td>
                    <td className="py-3 pr-4 text-slate-600">
                      {ev.organizationId?.name || 'Unknown'}
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-500">
                      {formatDate(ev.eventDate)}
                    </td>
                    <td className="py-3 pr-4">
                      {ev.totalRegistrations} / {ev.maxRegistrations}
                    </td>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-1.5">
                        <StatusBadge status={ev.status} />
                        {ev.takenDownByAdmin && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-800">
                            <ShieldAlert className="h-3 w-3" /> Taken Down
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3">
                      {ev.takenDownByAdmin ? (
                        <button
                          type="button"
                          onClick={() => handleRestore(ev)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                        >
                          <RotateCcw className="h-3.5 w-3.5" /> Restore
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleTakeDown(ev)}
                          className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                        >
                          <Ban className="h-3.5 w-3.5" /> Take Down
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
