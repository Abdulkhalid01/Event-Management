import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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
import { PageNavigation } from '../../components/PageNavigation';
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
      navigate('/admin/login', { replace: true });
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
      toast.success(`${org.name} ${!org.isActive ? 'activated' : 'deactivated'}.`);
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
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#1E293B]">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#14213D] px-4 py-3.5 text-white sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <PageNavigation variant="dark" fallbackTo="/admin/login" />
            <span className="hidden h-6 w-px bg-white/15 sm:inline-block" aria-hidden="true" />
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-5 w-5 text-[#2563EB]" />
              <div>
                <h1 className="text-sm font-bold sm:text-base">Platform Admin Console</h1>
                <p className="text-xs text-slate-300">{admin?.email}</p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-red-200 transition-colors hover:bg-[#DC2626] hover:text-white"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 p-4 sm:p-6">
        {/* Overview */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="card p-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
              <Building2 className="h-5 w-5" />
            </div>
            <p className="mt-3 text-2xl font-bold text-[#14213D]">
              {overview?.totalOrganizations ?? 0}
            </p>
            <p className="text-xs text-[#64748B]">
              Organizations ({overview?.activeOrganizations ?? 0} active)
            </p>
          </div>
          <div className="card p-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-[#14213D]">
              <CalendarDays className="h-5 w-5" />
            </div>
            <p className="mt-3 text-2xl font-bold text-[#14213D]">{overview?.totalEvents ?? 0}</p>
            <p className="text-xs text-[#64748B]">Total Platform Events</p>
          </div>
          <div className="card p-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-50 text-[#16A34A]">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <p className="mt-3 text-2xl font-bold text-[#14213D]">
              {overview?.publishedEvents ?? 0}
            </p>
            <p className="text-xs text-[#64748B]">Published Live Events</p>
          </div>
          <div className="card p-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
              <Users className="h-5 w-5" />
            </div>
            <p className="mt-3 text-2xl font-bold text-[#14213D]">
              {overview?.totalRegistrations ?? 0}
            </p>
            <p className="text-xs text-[#64748B]">Total Platform Registrations</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('organizations')}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
              activeTab === 'organizations'
                ? 'bg-[#14213D] text-white shadow-sm'
                : 'border border-slate-200 bg-white text-[#64748B] hover:bg-slate-50 hover:text-[#1E293B]'
            }`}
          >
            Organizations ({organizations.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('events')}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
              activeTab === 'events'
                ? 'bg-[#14213D] text-white shadow-sm'
                : 'border border-slate-200 bg-white text-[#64748B] hover:bg-slate-50 hover:text-[#1E293B]'
            }`}
          >
            All Events ({events.length})
          </button>
        </div>

        {activeTab === 'organizations' ? (
          <div className="card overflow-x-auto p-5">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold uppercase text-[#64748B]">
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
                  <tr key={org._id} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-4 font-semibold text-[#1E293B]">{org.name}</td>
                    <td className="py-3 pr-4 text-[#64748B]">{org.email}</td>
                    <td className="py-3 pr-4 text-[#1E293B]">{org.eventCount}</td>
                    <td className="py-3 pr-4 text-[#1E293B]">{org.registrationCount}</td>
                    <td className="py-3 pr-4">
                      <StatusBadge status={org.isActive ? 'Active' : 'Inactive'} />
                    </td>
                    <td className="py-3">
                      <button
                        type="button"
                        onClick={() => handleToggleOrg(org)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                          org.isActive
                            ? 'bg-red-50 text-[#DC2626] hover:bg-red-100'
                            : 'bg-green-50 text-[#16A34A] hover:bg-green-100'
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
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold uppercase text-[#64748B]">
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
                  <tr key={ev._id} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-[#1E293B]">{ev.title}</p>
                      <p className="font-mono text-xs text-[#64748B]">/event/{ev.slug}</p>
                    </td>
                    <td className="py-3 pr-4 text-[#64748B]">
                      {ev.organizationId?.name || 'Unknown'}
                    </td>
                    <td className="py-3 pr-4 text-xs text-[#64748B]">
                      {formatDate(ev.eventDate)}
                    </td>
                    <td className="py-3 pr-4 text-[#1E293B]">
                      {ev.totalRegistrations} / {ev.maxRegistrations}
                    </td>
                    <td className="py-3 pr-4">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <StatusBadge status={ev.status} />
                        {ev.takenDownByAdmin && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-[#DC2626]">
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
                          className="inline-flex items-center gap-1 rounded-lg bg-green-50 px-3 py-1.5 text-xs font-semibold text-[#16A34A] transition-colors hover:bg-green-100"
                        >
                          <RotateCcw className="h-3.5 w-3.5" /> Restore
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleTakeDown(ev)}
                          className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-3 py-1.5 text-xs font-semibold text-[#DC2626] transition-colors hover:bg-red-100"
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

      <footer className="border-t border-slate-200 bg-white px-4 py-4 text-xs text-[#64748B] sm:px-6">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <p>© {new Date().getFullYear()} EventHub Platform • Admin Oversight</p>
          <Link to="/" className="hover:text-[#1E293B]">
            Homepage
          </Link>
        </div>
      </footer>
    </div>
  );
}
