import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { DashboardLayout } from './layouts/DashboardLayout';
import { LoadingState } from './components/LoadingState';

import { LandingHomePage } from './pages/LandingHomePage';
import { LoginPage } from './pages/auth/LoginPage';
import { SignupPage } from './pages/auth/SignupPage';

const DashboardPage = lazy(() =>
  import('./pages/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const ProfilePage = lazy(() =>
  import('./pages/dashboard/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);
const EventListPage = lazy(() =>
  import('./pages/events/EventListPage').then((m) => ({ default: m.EventListPage }))
);
const EventFormPage = lazy(() =>
  import('./pages/events/EventFormPage').then((m) => ({ default: m.EventFormPage }))
);
const EventManagePage = lazy(() =>
  import('./pages/events/EventManagePage').then((m) => ({ default: m.EventManagePage }))
);
const LandingPageBuilderPage = lazy(() =>
  import('./pages/events/LandingPageBuilderPage').then((m) => ({
    default: m.LandingPageBuilderPage,
  }))
);
const FormBuilderPage = lazy(() =>
  import('./pages/events/FormBuilderPage').then((m) => ({ default: m.FormBuilderPage }))
);
const TicketManagerPage = lazy(() =>
  import('./pages/events/TicketManagerPage').then((m) => ({ default: m.TicketManagerPage }))
);
const PublicEventPage = lazy(() =>
  import('./pages/public/PublicEventPage').then((m) => ({ default: m.PublicEventPage }))
);
const RegistrationConfirmationPage = lazy(() =>
  import('./pages/public/RegistrationConfirmationPage').then((m) => ({
    default: m.RegistrationConfirmationPage,
  }))
);
const AdminLoginPage = lazy(() =>
  import('./pages/admin/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage }))
);
const AdminDashboardPage = lazy(() =>
  import('./pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster
          position="bottom-right"
          toastOptions={{
            duration: 3500,
            style: {
              background: '#FFFFFF',
              color: '#1E293B',
              border: '1px solid #E2E8F0',
              boxShadow: '0 4px 12px rgba(20, 33, 61, 0.08)',
              fontSize: '14px',
            },
            success: {
              iconTheme: { primary: '#16A34A', secondary: '#FFFFFF' },
            },
            error: {
              iconTheme: { primary: '#DC2626', secondary: '#FFFFFF' },
            },
          }}
        />
        <Suspense fallback={<LoadingState fullScreen message="Loading page..." />}>
          <Routes>
            <Route path="/" element={<LandingHomePage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/login" element={<LoginPage />} />

            {/* Public Event Routes (No Login Required) */}
            <Route path="/event/:slug" element={<PublicEventPage />} />
            <Route
              path="/event/:slug/confirmation/:registrationId"
              element={<RegistrationConfirmationPage />}
            />

            {/* Admin Portal */}
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route path="/admin/dashboard" element={<AdminDashboardPage />} />

            {/* Protected Organization Routes */}
            <Route element={<ProtectedRoute />}>
              <Route element={<DashboardLayout />}>
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/events" element={<EventListPage />} />
                <Route path="/events/new" element={<EventFormPage />} />
                <Route path="/events/:id/edit" element={<EventFormPage />} />
                <Route path="/events/:id/manage" element={<EventManagePage />} />
                <Route path="/events/:id/landing-page" element={<LandingPageBuilderPage />} />
                <Route path="/events/:id/form-builder" element={<FormBuilderPage />} />
                <Route path="/events/:id/tickets" element={<TicketManagerPage />} />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}
