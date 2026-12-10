import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Building2,
  CalendarDays,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { getMediaUrl } from '../utils/media';
import { PageNavigation } from '../components/PageNavigation';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/events', label: 'My Events', icon: CalendarDays },
  { to: '/events/new', label: 'Create Event', icon: PlusCircle },
  { to: '/profile', label: 'Organization Profile', icon: Building2 },
];

function getStudioBackFallback(pathname) {
  const manageSubMatch = pathname.match(
    /^\/events\/([^/]+)\/(edit|landing-page|form-builder|tickets)$/
  );
  if (manageSubMatch) {
    return `/events/${manageSubMatch[1]}/manage`;
  }
  if (/^\/events\/[^/]+\/manage$/.test(pathname) || pathname === '/events/new') {
    return '/events';
  }
  if (pathname === '/events' || pathname === '/profile') {
    return '/dashboard';
  }
  return '/';
}

export function DashboardLayout() {
  const { organization, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const mainScrollRef = useRef(null);

  useEffect(() => {
    if (mainScrollRef.current) {
      mainScrollRef.current.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [location.pathname]);

  const backFallback = getStudioBackFallback(location.pathname);

  const handleLogout = async () => {
    await logout();
    toast.success('Signed out successfully');
    navigate('/login');
  };

  const navContent = (
    <div className="flex h-full flex-col justify-between bg-[#14213D] text-slate-100">
      <div>
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <Link to="/dashboard" onClick={() => setSidebarOpen(false)} className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#2563EB] text-white shadow-sm">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-base font-bold tracking-tight text-white">EventHub</span>
              <span className="block text-[11px] text-slate-300">Organizer Studio</span>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1 text-slate-300 hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="space-y-1 px-3 py-5" aria-label="Organizer sidebar navigation">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/dashboard' || to === '/events'}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#2563EB] text-white shadow-sm'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="border-t border-white/10 p-4">
        <div className="mb-3 flex items-center gap-3 rounded-lg bg-white/10 p-2.5">
          {organization?.logoUrl ? (
            <img
              src={getMediaUrl(organization.logoUrl)}
              alt={organization.name}
              className="h-9 w-9 rounded-lg object-cover"
            />
          ) : (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#2563EB]/30 text-sm font-bold text-white">
              {organization?.name?.charAt(0)?.toUpperCase() || 'O'}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">{organization?.name}</p>
            <p className="truncate text-xs text-slate-300">{organization?.email}</p>
          </div>
        </div>

        <div className="space-y-1">
          <Link
            to="/"
            onClick={() => setSidebarOpen(false)}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
          >
            <Globe className="h-4 w-4" />
            <span>Public Homepage</span>
          </Link>
          <Link
            to="/admin/login"
            onClick={() => setSidebarOpen(false)}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
          >
            <ShieldCheck className="h-4 w-4" />
            <span>Admin Portal</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-red-200 transition-colors hover:bg-[#DC2626]/20 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-[#F8FAFC] text-[#1E293B]">
      {/* Desktop Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 overflow-hidden lg:block">
        {navContent}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#14213D]/60 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 h-full w-64 max-w-[85vw] overflow-hidden">
            {navContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div
        ref={mainScrollRef}
        className="flex h-screen min-w-0 flex-1 flex-col overflow-y-auto scroll-smooth"
      >
        <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-slate-200 bg-white/95 px-3 py-3 backdrop-blur sm:px-4 lg:px-8">
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="shrink-0 rounded-lg border border-slate-200 p-1.5 text-[#1E293B] hover:bg-slate-50 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <PageNavigation fallbackTo={backFallback} />

            <span className="hidden h-5 w-px bg-slate-200 md:inline-block" aria-hidden="true" />
            <h2 className="hidden truncate text-sm font-semibold text-[#64748B] md:block">
              {organization?.name || 'Organization Workspace'}
            </h2>
          </div>

          <Link to="/events/new" className="btn-blue shrink-0 py-1.5 px-2.5 text-xs sm:py-2 sm:px-4 sm:text-sm">
            <PlusCircle className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline">Quick Create Event</span>
            <span className="sm:hidden">Event</span>
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>

        <footer className="border-t border-slate-200 bg-white px-4 py-4 text-xs text-[#64748B] sm:px-6 lg:px-8">
          <div className="flex flex-col items-center justify-between gap-2 sm:flex-row">
            <p>© {new Date().getFullYear()} EventHub Platform • Organizer Studio</p>
            <div className="flex items-center gap-4">
              <Link to="/dashboard" className="hover:text-[#1E293B]">
                Dashboard
              </Link>
              <Link to="/events" className="hover:text-[#1E293B]">
                My Events
              </Link>
              <Link to="/" className="hover:text-[#1E293B]">
                Homepage
              </Link>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
