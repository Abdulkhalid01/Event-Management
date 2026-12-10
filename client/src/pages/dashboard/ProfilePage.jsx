import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Building2, Save } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { updateOrganizationProfile } from '../../services/authService';
import { getErrorMessage } from '../../services/api';
import { getMediaUrl } from '../../utils/media';
import {
  ImageActionButtons,
  UploadProgressBar,
  validateImageFile,
} from '../../components/ImageUploader';
import { PHONE_REGEX } from '../../utils/validators';

const profileSchema = z.object({
  name: z.string().trim().min(2, 'Organization name must be at least 2 characters').max(120),
  phone: z
    .string()
    .trim()
    .regex(PHONE_REGEX, 'Please enter a valid phone number'),
  description: z.string().max(1500, 'Description cannot exceed 1500 characters').optional(),
});

export function ProfilePage() {
  const { organization, setOrganization } = useAuth();
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');
  const [removeLogo, setRemoveLogo] = useState(false);
  const [logoError, setLogoError] = useState('');
  const [uploadProgress, setUploadProgress] = useState(null);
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
    e.target.value = '';
    if (!file) return;
    const validation = validateImageFile(file);
    if (!validation.valid) {
      setLogoError(validation.error);
      toast.error(validation.error);
      return;
    }
    setLogoError('');
    setRemoveLogo(false);
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  };

  const handleRemoveLogo = () => {
    setLogoFile(null);
    setLogoPreview('');
    setLogoError('');
    setRemoveLogo(true);
  };

  const onSubmit = async (values) => {
    setSaving(true);
    if (logoFile) setUploadProgress(0);
    try {
      const formData = new FormData();
      formData.append('name', values.name);
      formData.append('phone', values.phone);
      formData.append('description', values.description || '');
      if (logoFile) {
        formData.append('logo', logoFile);
      } else if (removeLogo) {
        formData.append('removeLogo', 'true');
      }
      const updated = await updateOrganizationProfile(
        formData,
        logoFile ? setUploadProgress : undefined
      );
      setOrganization(updated);
      setLogoFile(null);
      setLogoPreview('');
      setRemoveLogo(false);
      toast.success('Organization profile updated.');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to update profile.'));
    } finally {
      setSaving(false);
      setUploadProgress(null);
    }
  };

  const displayedLogo = removeLogo ? '' : logoPreview || getMediaUrl(organization?.logoUrl);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#14213D]">Organization Profile</h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Update your public organizer branding and contact details.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="card space-y-5 p-6">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-4">
            {displayedLogo ? (
              <img
                src={displayedLogo}
                alt={organization?.name}
                className="h-20 w-20 rounded-xl border border-slate-200 object-cover"
              />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
                <Building2 className="h-9 w-9" />
              </div>
            )}
            <div className="min-w-0 flex-1 space-y-1.5">
              <ImageActionButtons
                inputId="profile-logo"
                hasImage={Boolean(displayedLogo)}
                uploading={saving && Boolean(logoFile)}
                onFileSelect={handleLogoChange}
                onRemove={handleRemoveLogo}
                chooseLabel="Choose Logo"
                replaceLabel="Replace Logo"
                removeLabel="Remove Logo"
              />
              <p className="text-xs text-[#64748B]">JPG, JPEG, PNG, or WEBP up to 5MB</p>
              {logoFile && (
                <p className="text-xs font-medium text-[#2563EB]">
                  Preview ready — click Save Changes to upload to Cloudinary.
                </p>
              )}
              {logoError && (
                <p className="text-xs font-medium text-[#DC2626]">{logoError}</p>
              )}
            </div>
          </div>
          {saving && uploadProgress !== null && (
            <UploadProgressBar progress={uploadProgress} label="Uploading logo to Cloudinary..." />
          )}
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-[#1E293B]">Email Address</label>
          <input type="email" value={organization?.email || ''} disabled className="input-base" />
          <p className="mt-1 text-xs text-[#64748B]">Account email cannot be changed.</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="org-name" className="mb-1 block text-sm font-medium text-[#1E293B]">
              Organization Name
            </label>
            <input
              id="org-name"
              type="text"
              className={`input-base ${errors.name ? 'input-error' : ''}`}
              {...register('name')}
            />
            {errors.name && (
              <p className="mt-1 text-xs font-medium text-[#DC2626]">{errors.name.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="org-phone" className="mb-1 block text-sm font-medium text-[#1E293B]">
              Phone Number
            </label>
            <input
              id="org-phone"
              type="tel"
              className={`input-base ${errors.phone ? 'input-error' : ''}`}
              {...register('phone')}
            />
            {errors.phone && (
              <p className="mt-1 text-xs font-medium text-[#DC2626]">{errors.phone.message}</p>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="org-desc" className="mb-1 block text-sm font-medium text-[#1E293B]">
            Description
          </label>
          <textarea
            id="org-desc"
            rows={4}
            className={`input-base ${errors.description ? 'input-error' : ''}`}
            {...register('description')}
          />
          {errors.description && (
            <p className="mt-1 text-xs font-medium text-[#DC2626]">{errors.description.message}</p>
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
