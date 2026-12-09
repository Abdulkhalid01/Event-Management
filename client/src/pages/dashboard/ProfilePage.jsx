import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Building2, Save, Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { updateOrganizationProfile } from '../../services/authService';
import { getErrorMessage } from '../../services/api';
import { getMediaUrl } from '../../utils/media';

const profileSchema = z.object({
  name: z.string().trim().min(2, 'Organization name must be at least 2 characters').max(120),
  phone: z
    .string()
    .trim()
    .regex(/^[+]?[(]?[0-9]{1,4}[)]?[-\s./0-9]{6,16}$/, 'Please enter a valid phone number'),
  description: z.string().max(1500, 'Description cannot exceed 1500 characters').optional(),
});

export function ProfilePage() {
  const { organization, setOrganization } = useAuth();
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');
  const [saving, setSaving] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: organization?.name || '',
      phone: organization?.phone || '',
      description: organization?.description || '',
    },
  });

  const handleLogoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  };

  const onSubmit = async (values) => {
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('name', values.name);
      formData.append('phone', values.phone);
      formData.append('description', values.description || '');
      if (logoFile) {
        formData.append('logo', logoFile);
      }
      const updated = await updateOrganizationProfile(formData);
      setOrganization(updated);
      setLogoFile(null);
      toast.success('Organization profile updated.');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to update profile.'));
    } finally {
      setSaving(false);
    }
  };

  const displayedLogo = logoPreview || getMediaUrl(organization?.logoUrl);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Organization Profile</h1>
        <p className="mt-1 text-sm text-slate-500">
          Update your public organizer branding and contact details.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="card space-y-5 p-6">
        <div className="flex items-center gap-4">
          {displayedLogo ? (
            <img
              src={displayedLogo}
              alt={organization?.name}
              className="h-20 w-20 rounded-xl border border-slate-200 object-cover"
            />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Building2 className="h-9 w-9" />
            </div>
          )}
          <div>
            <label
              htmlFor="profile-logo"
              className="btn-secondary cursor-pointer py-2 text-xs"
            >
              <Upload className="h-4 w-4" />
              Change Logo
            </label>
            <input
              id="profile-logo"
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={handleLogoChange}
              className="sr-only"
            />
            <p className="mt-1.5 text-xs text-slate-500">PNG, JPG, WEBP up to 5MB</p>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Email Address</label>
          <input type="email" value={organization?.email || ''} disabled className="input-base" />
          <p className="mt-1 text-xs text-slate-400">Account email cannot be changed.</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="org-name" className="mb-1 block text-sm font-medium text-slate-700">
              Organization Name
            </label>
            <input id="org-name" type="text" className="input-base" {...register('name')} />
            {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>}
          </div>

          <div>
            <label htmlFor="org-phone" className="mb-1 block text-sm font-medium text-slate-700">
              Phone Number
            </label>
            <input id="org-phone" type="tel" className="input-base" {...register('phone')} />
            {errors.phone && <p className="mt-1 text-xs text-rose-600">{errors.phone.message}</p>}
          </div>
        </div>

        <div>
          <label htmlFor="org-desc" className="mb-1 block text-sm font-medium text-slate-700">
            Description
          </label>
          <textarea id="org-desc" rows={4} className="input-base" {...register('description')} />
          {errors.description && (
            <p className="mt-1 text-xs text-rose-600">{errors.description.message}</p>
          )}
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="btn-primary">
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
