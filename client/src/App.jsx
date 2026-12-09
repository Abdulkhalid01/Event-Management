import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { DashboardLayout } from './layouts/DashboardLayout';

import { LandingHomePage } from './pages/LandingHomePage';
import { SignupPage } from './pages/auth/SignupPage';
import { LoginPage } from './pages/auth/LoginPage';
import { DashboardPage } from './pages/dashboard/DashboardPage';
import { ProfilePage } from './pages/dashboard/ProfilePage';
import { EventListPage } from './pages/events/EventListPage';
import { EventFormPage } from './pages/events/EventFormPage';
import { EventManagePage } from './pages/events/EventManagePage';
import { LandingPageBuilderPage } from './pages/events/LandingPageBuilderPage';
import { FormBuilderPage } from './pages/events/FormBuilderPage';
import { TicketManagerPage } from './pages/events/TicketManagerPage';
import { PublicEventPage } from './pages/public/PublicEventPage';
import { RegistrationConfirmationPage } from './pages/public/RegistrationConfirmationPage';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster position="top-right" toastOptions={{ duration: 3500 }} />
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
      </BrowserRouter>
    </AuthProvider>
  );
}
