import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Image as ImageIcon, Plus, Save, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { createEvent, fetchEventById, updateEvent } from '../../services/eventService';
import { getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { LoadingState } from '../../components/LoadingState';
import { useSmartBack } from '../../components/PageNavigation';
import { toInputDate } from '../../utils/formatters';
import { getMediaUrl } from '../../utils/media';
import {
  IMAGE_ACCEPT_ATTR,
  ImageActionButtons,
  UploadProgressBar,
  validateImageFile,
} from '../../components/ImageUploader';
import { PHONE_REGEX } from '../../utils/validators';

const eventSchema = z.object({
  title: z.string().trim().min(3, 'Event name must be at least 3 characters').max(160),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(5000),
  category: z.string().trim().min(2, 'Please choose a category'),
  eventDate: z.string().min(1, 'Event date is required'),
  startTime: z.string().min(1, 'Start time is required'),
  endTime: z.string().min(1, 'End time is required'),
  venue: z.string().trim().min(2, 'Venue or meeting link is required').max(300),
  eventType: z.enum(['Online', 'Offline']),
  organizerName: z.string().trim().min(2, 'Organizer name is required').max(120),
  contactEmail: z.string().trim().email('Please enter a valid contact email'),
  contactPhone: z
    .string()
    .trim()
    .regex(PHONE_REGEX, 'Please enter a valid phone number'),
  maxRegistrations: z.coerce.number().int().min(1, 'Must allow at least 1 registration'),
});

const CATEGORIES = [
  'Technology & AI',
  'Business & Networking',
  'Workshop & Training',
  'Design & Creative',
  'Education & Campus',
  'Community & Meetup',
  'Conference & Summit',
  'Other',
];

export function EventFormPage() {
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();
  const { organization } = useAuth();
  const handleCancel = useSmartBack(isEditMode ? `/events/${id}/manage` : '/events');

  const [loading, setLoading] = useState(isEditMode);
  const [submitting, setSubmitting] = useState(false);
  const [bannerFile, setBannerFile] = useState(null);
  const [logoFile, setLogoFile] = useState(null);
  const [bannerPreview, setBannerPreview] = useState('');
  const [logoPreview, setLogoPreview] = useState('');
  const [removeBanner, setRemoveBanner] = useState(false);
  const [removeLogo, setRemoveLogo] = useState(false);
  const [existingPhotos, setExistingPhotos] = useState([]);
  const [pendingPhotos, setPendingPhotos] = useState([]); // { file, previewUrl }
  const [mediaError, setMediaError] = useState('');
  const [uploadProgress, setUploadProgress] = useState(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(eventSchema),
    defaultValues: {
      title: '',
      description: '',
      category: 'Technology & AI',
      eventDate: '',
      startTime: '09:30',
      endTime: '17:00',
      venue: '',
      eventType: 'Offline',
      organizerName: organization?.name || '',
      contactEmail: organization?.email || '',
      contactPhone: organization?.phone || '',
      maxRegistrations: 100,
    },
  });

  useEffect(() => {
    if (!isEditMode) return;
    let active = true;
    fetchEventById(id)
      .then((ev) => {
        if (!active) return;
        reset({
          title: ev.title,
          description: ev.description,
          category: ev.category,
          eventDate: toInputDate(ev.eventDate),
          startTime: ev.startTime,
          endTime: ev.endTime,
          venue: ev.venue,
          eventType: ev.eventType,
          organizerName: ev.organizerName,
          contactEmail: ev.contactEmail,
          contactPhone: ev.contactPhone,
          maxRegistrations: ev.maxRegistrations,
        });
        if (ev.bannerUrl) setBannerPreview(getMediaUrl(ev.bannerUrl));
        if (ev.logoUrl) setLogoPreview(getMediaUrl(ev.logoUrl));
        if (Array.isArray(ev.images)) setExistingPhotos(ev.images);
      })
      .catch((err) => {
        toast.error(getErrorMessage(err, 'Failed to load event details.'));
        navigate('/events');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, isEditMode, navigate, reset]);

  const handleFileChange = (type) => (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const validation = validateImageFile(file);
    if (!validation.valid) {
      setMediaError(validation.error);
      toast.error(validation.error);
      return;
    }
    setMediaError('');
    const url = URL.createObjectURL(file);
    if (type === 'banner') {
      setBannerFile(file);
      setBannerPreview(url);
      setRemoveBanner(false);
    } else {
      setLogoFile(file);
      setLogoPreview(url);
      setRemoveLogo(false);
    }
  };

  const handleRemoveSingleMedia = (type) => {
    setMediaError('');
    if (type === 'banner') {
      setBannerFile(null);
      setBannerPreview('');
      setRemoveBanner(true);
    } else {
      setLogoFile(null);
      setLogoPreview('');
      setRemoveLogo(true);
    }
  };

  const handlePhotosSelect = (e) => {
    const selectedFiles = Array.from(e.target.files || []);
    e.target.value = '';
    if (selectedFiles.length === 0) return;

    const totalCurrent = existingPhotos.length + pendingPhotos.length;
    if (totalCurrent + selectedFiles.length > 8) {
      const msg = 'You can upload up to 8 event photos per event.';
      setMediaError(msg);
      toast.error(msg);
      return;
    }

    const validItems = [];
    for (const file of selectedFiles) {
      const validation = validateImageFile(file);
      if (!validation.valid) {
        setMediaError(validation.error);
        toast.error(`${file.name}: ${validation.error}`);
        return;
      }
      validItems.push({ file, previewUrl: URL.createObjectURL(file) });
    }

    setMediaError('');
    setPendingPhotos((prev) => [...prev, ...validItems]);
  };

  const onSubmit = async (values) => {
    setSubmitting(true);
    const hasFiles = Boolean(bannerFile || logoFile || pendingPhotos.length > 0);
    if (hasFiles) setUploadProgress(0);

    try {
      const formData = new FormData();
      Object.entries(values).forEach(([key, val]) => {
        formData.append(key, String(val));
      });
      if (bannerFile) {
        formData.append('banner', bannerFile);
      } else if (isEditMode && removeBanner) {
        formData.append('removeBanner', 'true');
      }

      if (logoFile) {
        formData.append('logo', logoFile);
      } else if (isEditMode && removeLogo) {
        formData.append('removeLogo', 'true');
      }

      if (isEditMode) {
        formData.append('retainedImages', JSON.stringify(existingPhotos));
      }
      for (const item of pendingPhotos) {
        formData.append('photos', item.file);
      }

      const progressHandler = hasFiles ? setUploadProgress : undefined;
      if (isEditMode) {
        await updateEvent(id, formData, progressHandler);
        toast.success('Event details updated.');
        navigate(`/events/${id}/manage`);
      } else {
        const created = await createEvent(formData, progressHandler);
        toast.success('Event created! Customize your landing page next.');
        navigate(`/events/${created._id}/manage`);
      }
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to save event.'));
    } finally {
      setSubmitting(false);
      setUploadProgress(null);
    }
  };

  if (loading) {
    return <LoadingState message="Loading event details..." />;
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#14213D]">
          {isEditMode ? 'Edit Event Details' : 'Create New Event'}
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Fill in the core event information, schedule, venue, and branding media.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
        {/* Media Uploads */}
        <div className="card space-y-5 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[#14213D]">Event Media</h2>
            <span className="text-xs text-[#64748B]">JPG, JPEG, PNG, or WEBP up to 5MB</span>
          </div>

          {mediaError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-[#DC2626]">
              {mediaError}
            </div>
          )}

          {submitting && uploadProgress !== null && (
            <UploadProgressBar progress={uploadProgress} label="Uploading event images to Cloudinary..." />
          )}

          <div className="grid gap-6 md:grid-cols-3">
            <div className="space-y-2.5 md:col-span-2">
              <label className="block text-sm font-medium text-[#1E293B]">
                Event Banner Image
              </label>
              <div className="relative flex h-44 flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-slate-300 bg-[#F8FAFC]">
                {bannerPreview ? (
                  <img
                    src={bannerPreview}
                    alt="Event banner preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="text-center text-[#64748B]">
                    <ImageIcon className="mx-auto h-8 w-8" />
                    <p className="mt-1 text-xs">Recommended 1200×600px</p>
                  </div>
                )}
              </div>
              <ImageActionButtons
                inputId="banner-upload"
                hasImage={Boolean(bannerPreview)}
                uploading={submitting && Boolean(bannerFile)}
                onFileSelect={handleFileChange('banner')}
                onRemove={() => handleRemoveSingleMedia('banner')}
                chooseLabel="Choose Banner"
                replaceLabel="Replace Banner"
                removeLabel="Remove Banner"
              />
            </div>

            <div className="space-y-2.5">
              <label className="block text-sm font-medium text-[#1E293B]">Event Logo</label>
              <div className="relative flex h-44 flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-slate-300 bg-[#F8FAFC]">
                {logoPreview ? (
                  <img
                    src={logoPreview}
                    alt="Event logo preview"
                    className="h-28 w-28 rounded-xl object-cover shadow-sm"
                  />
                ) : (
                  <div className="text-center text-[#64748B]">
                    <ImageIcon className="mx-auto h-8 w-8" />
                    <p className="mt-1 text-xs">Square logo</p>
                  </div>
                )}
              </div>
              <ImageActionButtons
                inputId="logo-upload"
                hasImage={Boolean(logoPreview)}
                uploading={submitting && Boolean(logoFile)}
                onFileSelect={handleFileChange('logo')}
                onRemove={() => handleRemoveSingleMedia('logo')}
                chooseLabel="Choose Logo"
                replaceLabel="Replace Logo"
                removeLabel="Remove"
              />
            </div>
          </div>

          {/* Event Photos Gallery */}
          <div className="space-y-3 border-t border-slate-100 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-medium text-[#1E293B]">Event Photos (Optional)</h3>
                <p className="text-xs text-[#64748B]">
                  Add up to 8 event photos displayed on your public event page.
                </p>
              </div>
              <label
                htmlFor="event-photos-upload"
                className="btn-secondary cursor-pointer py-1.5 px-3 text-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Choose Event Photos</span>
              </label>
              <input
                id="event-photos-upload"
                type="file"
                multiple
                accept={IMAGE_ACCEPT_ATTR}
                onChange={handlePhotosSelect}
                className="sr-only"
              />
            </div>

            {(existingPhotos.length > 0 || pendingPhotos.length > 0) && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {existingPhotos.map((img, idx) => (
                  <div
                    key={img.publicId || img.imageUrl || idx}
                    className="group relative overflow-hidden rounded-lg border border-slate-200 bg-white"
                  >
                    <img
                      src={getMediaUrl(img.imageUrl)}
                      alt={`Event photo ${idx + 1}`}
                      className="h-24 w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setExistingPhotos((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="absolute right-1.5 top-1.5 rounded-md bg-white/90 p-1 text-[#DC2626] shadow hover:bg-white"
                      title="Remove photo"
                      aria-label="Remove event photo"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
                {pendingPhotos.map((item, idx) => (
                  <div
                    key={item.previewUrl}
                    className="relative overflow-hidden rounded-lg border border-[#2563EB]/40 bg-white"
                  >
                    <img
                      src={item.previewUrl}
                      alt={`Pending event photo ${idx + 1}`}
                      className="h-24 w-full object-cover"
                    />
                    <span className="absolute bottom-1 left-1 rounded bg-[#14213D]/85 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                      Ready to upload
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setPendingPhotos((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="absolute right-1.5 top-1.5 rounded-md bg-white/90 p-1 text-[#DC2626] shadow hover:bg-white"
                      title="Remove pending photo"
                      aria-label="Remove pending event photo"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Basic Information */}
        <div className="card space-y-4 p-6">
          <h2 className="text-base font-semibold text-[#14213D]">Basic Information</h2>

          <div>
            <label htmlFor="title" className="mb-1 block text-sm font-medium text-[#1E293B]">
              Event Name <span className="text-[#DC2626]">*</span>
            </label>
            <input
              id="title"
              type="text"
              placeholder="e.g., Global AI & Cloud Builders Summit 2026"
              className={`input-base ${errors.title ? 'input-error' : ''}`}
              {...register('title')}
            />
            {errors.title && (
              <p className="mt-1 text-xs font-medium text-[#DC2626]">{errors.title.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="description" className="mb-1 block text-sm font-medium text-[#1E293B]">
              Description <span className="text-[#DC2626]">*</span>
            </label>
            <textarea
              id="description"
              rows={4}
              placeholder="Describe what attendees will learn, experience, and take away..."
              className={`input-base ${errors.description ? 'input-error' : ''}`}
              {...register('description')}
            />
            {errors.description && (
              <p className="mt-1 text-xs font-medium text-[#DC2626]">{errors.description.message}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="category" className="mb-1 block text-sm font-medium text-[#1E293B]">
                Category <span className="text-[#DC2626]">*</span>
              </label>
              <select
                id="category"
                className={`input-base ${errors.category ? 'input-error' : ''}`}
                {...register('category')}
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              {errors.category && (
                <p className="mt-1 text-xs font-medium text-[#DC2626]">{errors.category.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="eventType" className="mb-1 block text-sm font-medium text-[#1E293B]">
                Event Type <span className="text-[#DC2626]">*</span>
              </label>
              <select id="eventType" className="input-base" {...register('eventType')}>
                <option value="Offline">Offline (In-Person)</option>
                <option value="Online">Online (Virtual)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="maxRegistrations"
                className="mb-1 block text-sm font-medium text-[#1E293B]"
              >
                Max Registration Limit <span className="text-[#DC2626]">*</span>
              </label>
              <input
                id="maxRegistrations"
                type="number"
                min={1}
                className={`input-base ${errors.maxRegistrations ? 'input-error' : ''}`}
                {...register('maxRegistrations')}
              />
              {errors.maxRegistrations && (
                <p className="mt-1 text-xs font-medium text-[#DC2626]">
                  {errors.maxRegistrations.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="eventDate" className="mb-1 block text-sm font-medium text-[#1E293B]">
                Event Date <span className="text-[#DC2626]">*</span>
              </label>
              <input
                id="eventDate"
                type="date"
                className={`input-base ${errors.eventDate ? 'input-error' : ''}`}
                {...register('eventDate')}
              />
              {errors.eventDate && (
                <p className="mt-1 text-xs font-medium text-[#DC2626]">{errors.eventDate.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="startTime" className="mb-1 block text-sm font-medium text-[#1E293B]">
                Start Time <span className="text-[#DC2626]">*</span>
              </label>
              <input
                id="startTime"
                type="time"
                className={`input-base ${errors.startTime ? 'input-error' : ''}`}
                {...register('startTime')}
              />
              {errors.startTime && (
                <p className="mt-1 text-xs font-medium text-[#DC2626]">{errors.startTime.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="endTime" className="mb-1 block text-sm font-medium text-[#1E293B]">
                End Time <span className="text-[#DC2626]">*</span>
              </label>
              <input
                id="endTime"
                type="time"
                className={`input-base ${errors.endTime ? 'input-error' : ''}`}
                {...register('endTime')}
              />
              {errors.endTime && (
                <p className="mt-1 text-xs font-medium text-[#DC2626]">{errors.endTime.message}</p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="venue" className="mb-1 block text-sm font-medium text-[#1E293B]">
              Venue / Location (or Online Stream Platform) <span className="text-[#DC2626]">*</span>
            </label>
            <input
              id="venue"
              type="text"
              placeholder="e.g., Convention Hall B, Bengaluru or Zoom Live Webinar"
              className={`input-base ${errors.venue ? 'input-error' : ''}`}
              {...register('venue')}
            />
            {errors.venue && (
              <p className="mt-1 text-xs font-medium text-[#DC2626]">{errors.venue.message}</p>
            )}
          </div>
        </div>

        {/* Organizer & Contact */}
        <div className="card space-y-4 p-6">
          <h2 className="text-base font-semibold text-[#14213D]">Organizer & Contact Details</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="organizerName"
                className="mb-1 block text-sm font-medium text-[#1E293B]"
              >
                Organizer Name <span className="text-[#DC2626]">*</span>
              </label>
              <input
                id="organizerName"
                type="text"
                className={`input-base ${errors.organizerName ? 'input-error' : ''}`}
                {...register('organizerName')}
              />
              {errors.organizerName && (
                <p className="mt-1 text-xs font-medium text-[#DC2626]">
                  {errors.organizerName.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="contactEmail"
                className="mb-1 block text-sm font-medium text-[#1E293B]"
              >
                Contact Email <span className="text-[#DC2626]">*</span>
              </label>
              <input
                id="contactEmail"
                type="email"
                className={`input-base ${errors.contactEmail ? 'input-error' : ''}`}
                {...register('contactEmail')}
              />
              {errors.contactEmail && (
                <p className="mt-1 text-xs font-medium text-[#DC2626]">
                  {errors.contactEmail.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="contactPhone"
                className="mb-1 block text-sm font-medium text-[#1E293B]"
              >
                Contact Phone <span className="text-[#DC2626]">*</span>
              </label>
              <input
                id="contactPhone"
                type="tel"
                className={`input-base ${errors.contactPhone ? 'input-error' : ''}`}
                {...register('contactPhone')}
              />
              {errors.contactPhone && (
                <p className="mt-1 text-xs font-medium text-[#DC2626]">
                  {errors.contactPhone.message}
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3">
          <button type="button" onClick={handleCancel} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="btn-primary">
            <Save className="h-4 w-4" />
            {submitting
              ? isEditMode
                ? 'Saving Changes...'
                : 'Creating Event...'
              : isEditMode
              ? 'Save Event Changes'
              : 'Create Event & Continue'}
          </button>
        </div>
      </form>
    </div>
  );
}
