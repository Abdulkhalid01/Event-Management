import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminLogin } from '../../services/adminService';
import { getErrorMessage } from '../../services/api';
import { PageNavigation } from '../../components/PageNavigation';
import { EMAIL_REGEX } from '../../utils/validators';

export function AdminLoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const next = {};
    if (!email.trim() || !EMAIL_REGEX.test(email.trim())) {
      next.email = 'Please enter a valid admin email address.';
    }
    if (!password) {
      next.password = 'Password is required.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      const { token } = await adminLogin({ email: email.trim(), password });
      localStorage.setItem('admin_token', token);
      toast.success('Admin authenticated.');
      navigate('/admin/dashboard');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Invalid admin credentials.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#1E293B]">
      <header className="border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <PageNavigation fallbackTo="/login" />
          <Link to="/" className="flex items-center gap-2 text-sm font-bold text-[#14213D]">
            <Sparkles className="h-4 w-4 text-[#2563EB]" />
            <span>EventHub</span>
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[#14213D] text-white shadow-sm">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h1 className="text-2xl font-bold text-[#14213D]">Platform Admin Portal</h1>
            <p className="mt-1 text-sm text-[#64748B]">
              Restricted access for platform moderation and oversight.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label htmlFor="admin-email" className="mb-1 block text-sm font-medium text-[#1E293B]">
                Admin Email
              </label>
              <input
                id="admin-email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setErrors((prev) => ({ ...prev, email: undefined }));
                }}
                placeholder="admin@eventhub.local"
                className={`input-base ${errors.email ? 'input-error' : ''}`}
              />
              {errors.email && (
                <p className="mt-1 text-xs font-medium text-[#DC2626]">{errors.email}</p>
              )}
            </div>

            <div>
              <label htmlFor="admin-pass" className="mb-1 block text-sm font-medium text-[#1E293B]">
                Password
              </label>
              <input
                id="admin-pass"
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setErrors((prev) => ({ ...prev, password: undefined }));
                }}
                placeholder="Enter admin password"
                className={`input-base ${errors.password ? 'input-error' : ''}`}
              />
              {errors.password && (
                <p className="mt-1 text-xs font-medium text-[#DC2626]">{errors.password}</p>
              )}
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
              {submitting ? 'Signing In...' : 'Sign In as Admin'}
            </button>
          </form>

          <div className="mt-6 border-t border-slate-100 pt-4 text-center text-xs text-[#64748B]">
            Looking for your organizer account?{' '}
            <Link to="/login" className="font-semibold text-[#2563EB] hover:text-[#1D4ED8]">
              Organization Sign In
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
