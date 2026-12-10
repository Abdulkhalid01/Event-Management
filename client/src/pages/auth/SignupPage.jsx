import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Building2, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage } from '../../services/api';
import { PageNavigation } from '../../components/PageNavigation';
import {
  ImageActionButtons,
  UploadProgressBar,
  validateImageFile,
} from '../../components/ImageUploader';
import { PHONE_REGEX } from '../../utils/validators';

const signupSchema = z.object({
  name: z.string().trim().min(2, 'Organization name must be at least 2 characters').max(120),
  email: z.string().trim().email('Please enter a valid email address'),
  phone: z
    .string()
    .trim()
    .regex(PHONE_REGEX, 'Please enter a valid phone number'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  description: z.string().max(1500, 'Description cannot exceed 1500 characters').optional(),
});

export function SignupPage() {
  const { register: registerOrg } = useAuth();
  const navigate = useNavigate();
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');
  const [logoError, setLogoError] = useState('');
  const [uploadProgress, setUploadProgress] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      password: '',
      description: '',
    },
  });

  const handleLogoChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const validation = validateImageFile(file);
    if (!validation.valid) {
      setLogoError(validation.error);
      toast.error(validation.error);
      return;
    }
    setLogoError('');
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  };

  const handleRemoveLogo = () => {
    setLogoFile(null);
    setLogoPreview('');
    setLogoError('');
  };

  const onSubmit = async (values) => {
    setSubmitting(true);
    if (logoFile) setUploadProgress(0);
    try {
      const formData = new FormData();
      formData.append('name', values.name);
      formData.append('email', values.email);
      formData.append('phone', values.phone);
      formData.append('password', values.password);
      formData.append('description', values.description || '');
      if (logoFile) {
        formData.append('logo', logoFile);
      }

      await registerOrg(formData, logoFile ? setUploadProgress : undefined);
      toast.success('Organization account created! Welcome to EventHub.');
      navigate('/dashboard');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Registration failed.'));
    } finally {
      setSubmitting(false);
      setUploadProgress(null);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#1E293B]">
      <header className="border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <PageNavigation fallbackTo="/" />
          <Link to="/" className="flex items-center gap-2 text-sm font-bold text-[#14213D]">
            <Sparkles className="h-4 w-4 text-[#2563EB]" />
            <span>EventHub</span>
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[#14213D] text-white shadow-sm">
              <Sparkles className="h-6 w-6" />
            </div>
            <h1 className="text-2xl font-bold text-[#14213D]">Create Organization Account</h1>
            <p className="mt-1 text-sm text-[#64748B]">
              Launch custom event landing pages and manage registrations in minutes.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div className="space-y-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5">
              <div className="flex flex-wrap items-center gap-4">
                {logoPreview ? (
                  <img
                    src={logoPreview}
                    alt="Organization logo preview"
                    className="h-14 w-14 rounded-xl border border-slate-200 object-cover"
                  />
                ) : (
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white text-[#64748B]">
                    <Building2 className="h-6 w-6" />
                  </div>
                )}
                <div className="min-w-0 flex-1 space-y-1.5">
                  <ImageActionButtons
                    inputId="org-logo-input"
                    hasImage={Boolean(logoPreview)}
                    uploading={submitting && Boolean(logoFile)}
                    onFileSelect={handleLogoChange}
                    onRemove={handleRemoveLogo}
                    chooseLabel="Choose Organization Logo"
                    replaceLabel="Replace Logo"
                    removeLabel="Remove"
                  />
                  <p className="text-xs text-[#64748B]">
                    Optional. JPG, JPEG, PNG, or WEBP up to 5MB.
                  </p>
                  {logoError && (
                    <p className="text-xs font-medium text-[#DC2626]">{logoError}</p>
                  )}
                </div>
              </div>
              {submitting && uploadProgress !== null && (
                <UploadProgressBar progress={uploadProgress} label="Uploading logo to Cloudinary..." />
              )}
            </div>

            <div>
              <label htmlFor="name" className="mb-1 block text-sm font-medium text-[#1E293B]">
                Organization Name <span className="text-[#DC2626]">*</span>
              </label>
              <input
                id="name"
                type="text"
                placeholder="Acme Events & Tech Community"
                className={`input-base ${errors.name ? 'input-error' : ''}`}
                {...register('name')}
              />
              {errors.name && (
                <p className="mt-1 text-xs font-medium text-[#DC2626]">{errors.name.message}</p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="email" className="mb-1 block text-sm font-medium text-[#1E293B]">
                  Email Address <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  id="email"
                  type="email"
                  placeholder="team@organization.com"
                  className={`input-base ${errors.email ? 'input-error' : ''}`}
                  {...register('email')}
                />
                {errors.email && (
                  <p className="mt-1 text-xs font-medium text-[#DC2626]">{errors.email.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="phone" className="mb-1 block text-sm font-medium text-[#1E293B]">
                  Phone Number <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  id="phone"
                  type="tel"
                  placeholder="+91 98765 43210"
                  className={`input-base ${errors.phone ? 'input-error' : ''}`}
                  {...register('phone')}
                />
                {errors.phone && (
                  <p className="mt-1 text-xs font-medium text-[#DC2626]">{errors.phone.message}</p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="password" className="mb-1 block text-sm font-medium text-[#1E293B]">
                Password <span className="text-[#DC2626]">*</span>
              </label>
              <input
                id="password"
                type="password"
                placeholder="Minimum 8 characters"
                className={`input-base ${errors.password ? 'input-error' : ''}`}
                {...register('password')}
              />
              {errors.password && (
                <p className="mt-1 text-xs font-medium text-[#DC2626]">{errors.password.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="description" className="mb-1 block text-sm font-medium text-[#1E293B]">
                Organization Description
              </label>
              <textarea
                id="description"
                rows={3}
                placeholder="Tell attendees about your organization and the events you host..."
                className={`input-base ${errors.description ? 'input-error' : ''}`}
                {...register('description')}
              />
              {errors.description && (
                <p className="mt-1 text-xs font-medium text-[#DC2626]">
                  {errors.description.message}
                </p>
              )}
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
              {submitting ? 'Creating Account...' : 'Create Organization Account'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#64748B]">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-[#2563EB] hover:text-[#1D4ED8]">
              Sign in to your dashboard
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
