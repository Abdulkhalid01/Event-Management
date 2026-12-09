import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, Image as ImageIcon, Save, Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import { createEvent, fetchEventById, updateEvent } from '../../services/eventService';
import { getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { LoadingState } from '../../components/LoadingState';
import { toInputDate } from '../../utils/formatters';
import { getMediaUrl } from '../../utils/media';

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
    .regex(/^[+]?[(]?[0-9]{1,4}[)]?[-\s./0-9]{6,16}$/, 'Please enter a valid phone number'),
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

  const [loading, setLoading] = useState(isEditMode);
  const [submitting, setSubmitting] = useState(false);
  const [bannerFile, setBannerFile] = useState(null);
  const [logoFile, setLogoFile] = useState(null);
  const [bannerPreview, setBannerPreview] = useState('');
  const [logoPreview, setLogoPreview] = useState('');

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
    if (!file) return;
    const url = URL.createObjectURL(file);
    if (type === 'banner') {
      setBannerFile(file);
      setBannerPreview(url);
    } else {
      setLogoFile(file);
      setLogoPreview(url);
    }
  };

  const onSubmit = async (values) => {
    setSubmitting(true);
    try {
      const formData = new FormData();
      Object.entries(values).forEach(([key, val]) => {
        formData.append(key, String(val));
      });
      if (bannerFile) formData.append('banner', bannerFile);
      if (logoFile) formData.append('logo', logoFile);

      if (isEditMode) {
        await updateEvent(id, formData);
        toast.success('Event details updated.');
        navigate(`/events/${id}/manage`);
      } else {
        const created = await createEvent(formData);
        toast.success('Event created! Customize your landing page next.');
        navigate(`/events/${created._id}/manage`);
      }
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to save event.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingState message="Loading event details..." />;
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center gap-3">
        <Link
          to={isEditMode ? `/events/${id}/manage` : '/events'}
          className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {isEditMode ? 'Edit Event Details' : 'Create New Event'}
          </h1>
          <p className="text-sm text-slate-500">
            Fill in the core event information, schedule, venue, and branding media.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
        {/* Media Uploads */}
        <div className="card space-y-4 p-6">
          <h2 className="text-base font-semibold text-slate-900">Event Media</h2>
          <div className="grid gap-6 md:grid-cols-3">
            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Event Banner Image
              </label>
              <div className="relative flex h-44 flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-slate-300 bg-slate-50">
                {bannerPreview ? (
                  <img
                    src={bannerPreview}
                    alt="Event banner preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="text-center text-slate-400">
                    <ImageIcon className="mx-auto h-8 w-8" />
                    <p className="mt-1 text-xs">Recommended 1200×600px</p>
                  </div>
                )}
                <label
                  htmlFor="banner-upload"
                  className="btn-secondary absolute bottom-3 right-3 cursor-pointer py-1.5 text-xs shadow"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {bannerPreview ? 'Replace Banner' : 'Upload Banner'}
                </label>
                <input
                  id="banner-upload"
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={handleFileChange('banner')}
                  className="sr-only"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Event Logo</label>
              <div className="relative flex h-44 flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-slate-300 bg-slate-50">
                {logoPreview ? (
                  <img
                    src={logoPreview}
                    alt="Event logo preview"
                    className="h-28 w-28 rounded-xl object-cover shadow-sm"
                  />
                ) : (
                  <div className="text-center text-slate-400">
                    <ImageIcon className="mx-auto h-8 w-8" />
                    <p className="mt-1 text-xs">Square logo</p>
                  </div>
                )}
                <label
                  htmlFor="logo-upload"
                  className="btn-secondary absolute bottom-3 cursor-pointer py-1.5 text-xs shadow"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {logoPreview ? 'Replace' : 'Upload Logo'}
                </label>
                <input
                  id="logo-upload"
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={handleFileChange('logo')}
                  className="sr-only"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Basic Information */}
        <div className="card space-y-4 p-6">
          <h2 className="text-base font-semibold text-slate-900">Basic Information</h2>

          <div>
            <label htmlFor="title" className="mb-1 block text-sm font-medium text-slate-700">
              Event Name <span className="text-rose-500">*</span>
            </label>
            <input
              id="title"
              type="text"
              placeholder="e.g., Global AI & Cloud Builders Summit 2026"
              className="input-base"
              {...register('title')}
            />
            {errors.title && <p className="mt-1 text-xs text-rose-600">{errors.title.message}</p>}
          </div>

          <div>
            <label htmlFor="description" className="mb-1 block text-sm font-medium text-slate-700">
              Description <span className="text-rose-500">*</span>
            </label>
            <textarea
              id="description"
              rows={4}
              placeholder="Describe what attendees will learn, experience, and take away..."
              className="input-base"
              {...register('description')}
            />
            {errors.description && (
              <p className="mt-1 text-xs text-rose-600">{errors.description.message}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="category" className="mb-1 block text-sm font-medium text-slate-700">
                Category <span className="text-rose-500">*</span>
              </label>
              <select id="category" className="input-base" {...register('category')}>
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              {errors.category && (
                <p className="mt-1 text-xs text-rose-600">{errors.category.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="eventType" className="mb-1 block text-sm font-medium text-slate-700">
                Event Type <span className="text-rose-500">*</span>
              </label>
              <select id="eventType" className="input-base" {...register('eventType')}>
                <option value="Offline">Offline (In-Person)</option>
                <option value="Online">Online (Virtual)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="maxRegistrations"
                className="mb-1 block text-sm font-medium text-slate-700"
              >
                Max Registration Limit <span className="text-rose-500">*</span>
              </label>
              <input
                id="maxRegistrations"
                type="number"
                min={1}
                className="input-base"
                {...register('maxRegistrations')}
              />
              {errors.maxRegistrations && (
                <p className="mt-1 text-xs text-rose-600">{errors.maxRegistrations.message}</p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="eventDate" className="mb-1 block text-sm font-medium text-slate-700">
                Event Date <span className="text-rose-500">*</span>
              </label>
              <input id="eventDate" type="date" className="input-base" {...register('eventDate')} />
              {errors.eventDate && (
                <p className="mt-1 text-xs text-rose-600">{errors.eventDate.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="startTime" className="mb-1 block text-sm font-medium text-slate-700">
                Start Time <span className="text-rose-500">*</span>
              </label>
              <input id="startTime" type="time" className="input-base" {...register('startTime')} />
              {errors.startTime && (
                <p className="mt-1 text-xs text-rose-600">{errors.startTime.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="endTime" className="mb-1 block text-sm font-medium text-slate-700">
                End Time <span className="text-rose-500">*</span>
              </label>
              <input id="endTime" type="time" className="input-base" {...register('endTime')} />
              {errors.endTime && (
                <p className="mt-1 text-xs text-rose-600">{errors.endTime.message}</p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="venue" className="mb-1 block text-sm font-medium text-slate-700">
              Venue / Location (or Online Stream Platform) <span className="text-rose-500">*</span>
            </label>
            <input
              id="venue"
              type="text"
              placeholder="e.g., Convention Hall B, Bengaluru or Zoom Live Webinar"
              className="input-base"
              {...register('venue')}
            />
            {errors.venue && <p className="mt-1 text-xs text-rose-600">{errors.venue.message}</p>}
          </div>
        </div>

        {/* Organizer & Contact */}
        <div className="card space-y-4 p-6">
          <h2 className="text-base font-semibold text-slate-900">Organizer & Contact Details</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="organizerName"
                className="mb-1 block text-sm font-medium text-slate-700"
              >
                Organizer Name <span className="text-rose-500">*</span>
              </label>
              <input
                id="organizerName"
                type="text"
                className="input-base"
                {...register('organizerName')}
              />
              {errors.organizerName && (
                <p className="mt-1 text-xs text-rose-600">{errors.organizerName.message}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="contactEmail"
                className="mb-1 block text-sm font-medium text-slate-700"
              >
                Contact Email <span className="text-rose-500">*</span>
              </label>
              <input
                id="contactEmail"
                type="email"
                className="input-base"
                {...register('contactEmail')}
              />
              {errors.contactEmail && (
                <p className="mt-1 text-xs text-rose-600">{errors.contactEmail.message}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="contactPhone"
                className="mb-1 block text-sm font-medium text-slate-700"
              >
                Contact Phone <span className="text-rose-500">*</span>
              </label>
              <input
                id="contactPhone"
                type="tel"
                className="input-base"
                {...register('contactPhone')}
              />
              {errors.contactPhone && (
                <p className="mt-1 text-xs text-rose-600">{errors.contactPhone.message}</p>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3">
          <Link
            to={isEditMode ? `/events/${id}/manage` : '/events'}
            className="btn-secondary"
          >
            Cancel
          </Link>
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
