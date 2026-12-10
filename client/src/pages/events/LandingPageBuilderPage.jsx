import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Monitor,
  Palette,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  deleteEventMedia,
  fetchEventById,
  saveLandingPageConfig,
  uploadEventAsset,
} from '../../services/eventService';
import { getErrorMessage } from '../../services/api';
import { LoadingState } from '../../components/LoadingState';
import { LandingPageRenderer } from '../../components/LandingPageRenderer';
import { getMediaUrl } from '../../utils/media';
import {
  ImageActionButtons,
  UploadProgressBar,
  validateImageFile,
} from '../../components/ImageUploader';

const SECTION_TEMPLATES = {
  about: {
    type: 'about',
    title: 'About the Event',
    subtitle: 'What to expect',
    content: 'Share the mission, audience, and key goals of your event.',
    imageUrl: '',
    items: [],
    isVisible: true,
  },
  schedule: {
    type: 'schedule',
    title: 'Event Schedule',
    subtitle: 'Agenda & sessions',
    content: 'Here is our planned schedule for attendees.',
    imageUrl: '',
    items: [{ time: '10:00 AM', title: 'Opening Session', speaker: 'Host', description: '' }],
    isVisible: true,
  },
  speakers: {
    type: 'speakers',
    title: 'Speakers & Guests',
    subtitle: 'Featured voices',
    content: 'Meet our keynote speakers and panelists.',
    imageUrl: '',
    items: [{ name: 'Guest Speaker', role: 'Industry Expert', bio: '', photoUrl: '' }],
    isVisible: true,
  },
  sponsors: {
    type: 'sponsors',
    title: 'Sponsors & Partners',
    subtitle: 'Supported by',
    content: 'Organizations making this event possible.',
    imageUrl: '',
    items: [{ name: 'Partner Name', tier: 'Gold Sponsor', website: '', logoUrl: '' }],
    isVisible: true,
  },
  venue: {
    type: 'venue',
    title: 'Venue Details',
    subtitle: 'Directions & access',
    content: 'Location and arrival instructions for attendees.',
    imageUrl: '',
    items: [{ label: 'Address', value: '' }],
    isVisible: true,
  },
  faq: {
    type: 'faq',
    title: 'Frequently Asked Questions',
    subtitle: 'Common questions answered',
    content: '',
    imageUrl: '',
    items: [{ question: 'Who can attend?', answer: 'Open to all registered participants.' }],
    isVisible: true,
  },
  contact: {
    type: 'contact',
    title: 'Contact Information',
    subtitle: 'Reach the organizing team',
    content: 'Contact us for questions or partnerships.',
    imageUrl: '',
    items: [{ label: 'Email', value: '' }],
    isVisible: true,
  },
};

const COLOR_PRESETS = [
  { name: 'Navy SaaS', primaryColor: '#14213D', accentColor: '#2563EB', backgroundColor: '#F8FAFC', surfaceColor: '#FFFFFF', textColor: '#1E293B' },
  { name: 'Indigo SaaS', primaryColor: '#4F46E5', accentColor: '#0EA5E9', backgroundColor: '#F8FAFC', surfaceColor: '#FFFFFF', textColor: '#0F172A' },
  { name: 'Emerald Summit', primaryColor: '#059669', accentColor: '#10B981', backgroundColor: '#F0FDF4', surfaceColor: '#FFFFFF', textColor: '#064E3B' },
  { name: 'Midnight Tech', primaryColor: '#6366F1', accentColor: '#F43F5E', backgroundColor: '#0F172A', surfaceColor: '#1E293B', textColor: '#F8FAFC' },
  { name: 'Amber Creative', primaryColor: '#D97706', accentColor: '#EA580C', backgroundColor: '#FFFBEB', surfaceColor: '#FFFFFF', textColor: '#1C1917' },
];

export function LandingPageBuilderPage() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState('');
  const [uploadProgress, setUploadProgress] = useState(null);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [activeTab, setActiveTab] = useState('content');

  useEffect(() => {
    fetchEventById(id)
      .then((ev) => {
        setEvent(ev);
        setConfig(
          ev.landingPageConfig || {
            heading: ev.title,
            description: ev.description,
            highlights: [],
            bannerUrl: ev.bannerUrl || '',
            theme: COLOR_PRESETS[0],
            sections: [],
          }
        );
      })
      .catch((err) => toast.error(getErrorMessage(err, 'Failed to load landing page.')))
      .finally(() => setLoading(false));
  }, [id]);

  const handleUploadImage = async (key, file, onResult) => {
    if (!file) return;
    const validation = validateImageFile(file);
    if (!validation.valid) {
      toast.error(validation.error);
      return;
    }

    setUploadingKey(key);
    setUploadProgress(0);
    try {
      const uploaded = await uploadEventAsset(file, setUploadProgress);
      onResult(uploaded);
      toast.success('Image uploaded to Cloudinary.');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to upload image.'));
    } finally {
      setUploadingKey('');
      setUploadProgress(null);
    }
  };

  const handleRemoveUploadedImage = async (publicId, clearFn) => {
    clearFn();
    if (publicId) {
      await deleteEventMedia(publicId).catch(() => {});
    }
  };

  const addSection = (type) => {
    const template = SECTION_TEMPLATES[type];
    const newSec = {
      ...JSON.parse(JSON.stringify(template)),
      id: `sec_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    };
    setConfig((prev) => ({ ...prev, sections: [...(prev.sections || []), newSec] }));
    toast.success(`Added "${template.title}" section.`);
  };

  const moveSection = (index, direction) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= config.sections.length) return;
    setConfig((prev) => {
      const next = [...prev.sections];
      const [moved] = next.splice(index, 1);
      next.splice(targetIdx, 0, moved);
      return { ...prev, sections: next };
    });
  };

  const removeSection = (index) => {
    setConfig((prev) => ({
      ...prev,
      sections: prev.sections.filter((_, i) => i !== index),
    }));
  };

  const updateSectionField = (index, field, value) => {
    setConfig((prev) => {
      const next = [...prev.sections];
      next[index] = { ...next[index], [field]: value };
      return { ...prev, sections: next };
    });
  };

  const addSectionItem = (secIndex, defaultItem) => {
    setConfig((prev) => {
      const next = [...prev.sections];
      const items = [...(next[secIndex].items || []), defaultItem];
      next[secIndex] = { ...next[secIndex], items };
      return { ...prev, sections: next };
    });
  };

  const updateSectionItem = (secIndex, itemIndex, key, value) => {
    setConfig((prev) => {
      const next = [...prev.sections];
      const items = [...(next[secIndex].items || [])];
      items[itemIndex] = { ...items[itemIndex], [key]: value };
      next[secIndex] = { ...next[secIndex], items };
      return { ...prev, sections: next };
    });
  };

  const removeSectionItem = (secIndex, itemIndex) => {
    setConfig((prev) => {
      const next = [...prev.sections];
      next[secIndex] = {
        ...next[secIndex],
        items: next[secIndex].items.filter((_, i) => i !== itemIndex),
      };
      return { ...prev, sections: next };
    });
  };

  const handleSave = async () => {
    if (!config.heading?.trim()) {
      toast.error('Page heading is required.');
      return;
    }
    setSaving(true);
    try {
      const updated = await saveLandingPageConfig(id, config);
      setEvent(updated);
      setConfig(updated.landingPageConfig);
      toast.success('Landing page saved!');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save landing page.'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState message="Loading Landing Page Builder..." />;
  if (!event || !config) return null;

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <div className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-lg font-bold text-[#14213D]">Landing Page Builder</h1>
          <p className="text-xs text-[#64748B]">{event.title}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowPreviewModal(true)}
            className="btn-secondary"
          >
            <Monitor className="h-4 w-4" />
            Full Preview
          </button>
          <button type="button" onClick={handleSave} disabled={saving} className="btn-primary">
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Landing Page'}
          </button>
        </div>
      </div>

      {/* Builder Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: 'content', label: 'Hero & Highlights' },
          { id: 'sections', label: `Sections (${config.sections?.length || 0})` },
          { id: 'theme', label: 'Colors & Typography' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
              activeTab === tab.id
                ? 'bg-[#14213D] text-white'
                : 'border border-slate-200 bg-white text-[#64748B] hover:bg-slate-50 hover:text-[#1E293B]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-12">
        {/* Left Editor Panel */}
        <div className="space-y-5 xl:col-span-7">
          {activeTab === 'content' && (
            <div className="card space-y-5 p-6">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Page Heading <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  type="text"
                  value={config.heading}
                  onChange={(e) => setConfig({ ...config, heading: e.target.value })}
                  className="input-base"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Hero Description
                </label>
                <textarea
                  rows={4}
                  value={config.description}
                  onChange={(e) => setConfig({ ...config, description: e.target.value })}
                  className="input-base"
                />
              </div>

              <div className="space-y-2.5">
                <label className="block text-sm font-medium text-slate-700">
                  Custom Hero Banner Image
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  {config.bannerUrl && (
                    <img
                      src={getMediaUrl(config.bannerUrl)}
                      alt="Hero banner"
                      className="h-16 w-28 rounded-lg border border-slate-200 object-cover"
                    />
                  )}
                  <ImageActionButtons
                    inputId="lp-hero-banner-input"
                    hasImage={Boolean(config.bannerUrl)}
                    uploading={uploadingKey === 'hero-banner'}
                    onFileSelect={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      handleUploadImage('hero-banner', file, ({ imageUrl, publicId }) =>
                        setConfig((prev) => ({
                          ...prev,
                          bannerUrl: imageUrl,
                          bannerPublicId: publicId,
                        }))
                      );
                    }}
                    onRemove={() =>
                      handleRemoveUploadedImage(config.bannerPublicId, () =>
                        setConfig((prev) => ({ ...prev, bannerUrl: '', bannerPublicId: '' }))
                      )
                    }
                    chooseLabel="Choose Banner Image"
                    replaceLabel="Replace Banner"
                    removeLabel="Remove Banner"
                  />
                </div>
                {uploadingKey === 'hero-banner' && uploadProgress !== null && (
                  <UploadProgressBar progress={uploadProgress} label="Uploading hero banner..." />
                )}
              </div>

              {/* Event Highlights */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="text-sm font-medium text-slate-700">Event Highlights</label>
                  <button
                    type="button"
                    onClick={() =>
                      setConfig({
                        ...config,
                        highlights: [...(config.highlights || []), 'New event highlight'],
                      })
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8]"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Highlight
                  </button>
                </div>

                <div className="space-y-2">
                  {(config.highlights || []).map((hl, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={hl}
                        onChange={(e) => {
                          const next = [...config.highlights];
                          next[idx] = e.target.value;
                          setConfig({ ...config, highlights: next });
                        }}
                        className="input-base"
                        placeholder="Highlight point..."
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setConfig({
                            ...config,
                            highlights: config.highlights.filter((_, i) => i !== idx),
                          })
                        }
                        className="rounded-lg p-2 text-[#DC2626] hover:bg-red-50"
                        aria-label="Remove highlight"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'sections' && (
            <div className="space-y-4">
              {/* Add Section Bar */}
              <div className="card p-4">
                <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Add a New Section
                </p>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(SECTION_TEMPLATES).map(([type, tpl]) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => addSection(type)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#1E293B] transition-colors hover:border-[#2563EB] hover:bg-[#EFF6FF] hover:text-[#2563EB]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {tpl.title}
                    </button>
                  ))}
                </div>
              </div>

              {/* Section Editors */}
              {(config.sections || []).map((sec, idx) => (
                <div key={sec.id} className="card space-y-4 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-[#EFF6FF] px-2 py-0.5 text-[11px] font-bold uppercase text-[#2563EB]">
                        {sec.type}
                      </span>
                      <span className="text-sm font-semibold text-slate-900">{sec.title}</span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveSection(idx, -1)}
                        disabled={idx === 0}
                        className="rounded border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-30"
                        title="Move Up"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveSection(idx, 1)}
                        disabled={idx === config.sections.length - 1}
                        className="rounded border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-30"
                        title="Move Down"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateSectionField(idx, 'isVisible', sec.isVisible === false)
                        }
                        className="rounded border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                        title={sec.isVisible === false ? 'Show Section' : 'Hide Section'}
                      >
                        {sec.isVisible === false ? (
                          <EyeOff className="h-3.5 w-3.5 text-slate-400" />
                        ) : (
                          <Eye className="h-3.5 w-3.5 text-[#16A34A]" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeSection(idx)}
                        className="rounded border border-red-200 p-1.5 text-[#DC2626] hover:bg-red-50"
                        title="Remove Section"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-600">
                        Section Title
                      </label>
                      <input
                        type="text"
                        value={sec.title}
                        onChange={(e) => updateSectionField(idx, 'title', e.target.value)}
                        className="input-base"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-600">
                        Subtitle
                      </label>
                      <input
                        type="text"
                        value={sec.subtitle || ''}
                        onChange={(e) => updateSectionField(idx, 'subtitle', e.target.value)}
                        className="input-base"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      Section Content
                    </label>
                    <textarea
                      rows={3}
                      value={sec.content || ''}
                      onChange={(e) => updateSectionField(idx, 'content', e.target.value)}
                      className="input-base"
                    />
                  </div>

                  {/* Section Image */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-3">
                      {sec.imageUrl && (
                        <img
                          src={getMediaUrl(sec.imageUrl)}
                          alt={sec.title}
                          className="h-12 w-20 rounded-lg border object-cover"
                        />
                      )}
                      <ImageActionButtons
                        inputId={`sec-img-${sec.id}`}
                        hasImage={Boolean(sec.imageUrl)}
                        uploading={uploadingKey === sec.id}
                        onFileSelect={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          handleUploadImage(sec.id, file, ({ imageUrl, publicId }) => {
                            setConfig((prev) => {
                              const next = [...prev.sections];
                              next[idx] = { ...next[idx], imageUrl, publicId };
                              return { ...prev, sections: next };
                            });
                          });
                        }}
                        onRemove={() =>
                          handleRemoveUploadedImage(sec.publicId, () => {
                            setConfig((prev) => {
                              const next = [...prev.sections];
                              next[idx] = { ...next[idx], imageUrl: '', publicId: '' };
                              return { ...prev, sections: next };
                            });
                          })
                        }
                        chooseLabel="Choose Section Image"
                        replaceLabel="Replace Image"
                        removeLabel="Remove Image"
                      />
                    </div>
                    {uploadingKey === sec.id && uploadProgress !== null && (
                      <UploadProgressBar progress={uploadProgress} label="Uploading section image..." />
                    )}
                  </div>

                  {/* Structured Items per Section Type */}
                  {sec.type === 'schedule' && (
                    <div className="space-y-2 border-t border-slate-100 pt-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-700">Schedule Slots</span>
                        <button
                          type="button"
                          onClick={() =>
                            addSectionItem(idx, {
                              time: '11:00 AM',
                              title: 'New Session',
                              speaker: '',
                              description: '',
                            })
                          }
                          className="text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8]"
                        >
                          + Add Slot
                        </button>
                      </div>
                      {(sec.items || []).map((item, iIdx) => (
                        <div key={iIdx} className="grid gap-2 rounded-lg bg-slate-50 p-3 sm:grid-cols-4">
                          <input
                            placeholder="Time"
                            value={item.time || ''}
                            onChange={(e) => updateSectionItem(idx, iIdx, 'time', e.target.value)}
                            className="input-base"
                          />
                          <input
                            placeholder="Session Title"
                            value={item.title || ''}
                            onChange={(e) => updateSectionItem(idx, iIdx, 'title', e.target.value)}
                            className="input-base sm:col-span-2"
                          />
                          <div className="flex gap-1">
                            <input
                              placeholder="Speaker"
                              value={item.speaker || ''}
                              onChange={(e) =>
                                updateSectionItem(idx, iIdx, 'speaker', e.target.value)
                              }
                              className="input-base"
                            />
                            <button
                              type="button"
                              onClick={() => removeSectionItem(idx, iIdx)}
                              className="p-2 text-[#DC2626] hover:text-[#B91C1C]"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {sec.type === 'speakers' && (
                    <div className="space-y-2 border-t border-slate-100 pt-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-700">Speakers</span>
                        <button
                          type="button"
                          onClick={() =>
                            addSectionItem(idx, {
                              name: 'New Speaker',
                              role: 'Role / Company',
                              bio: '',
                              photoUrl: '',
                            })
                          }
                          className="text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8]"
                        >
                          + Add Speaker
                        </button>
                      </div>
                      {(sec.items || []).map((item, iIdx) => (
                        <div key={iIdx} className="space-y-2 rounded-lg bg-slate-50 p-3">
                          <div className="flex flex-col gap-2 sm:flex-row">
                            <input
                              placeholder="Speaker Name"
                              value={item.name || ''}
                              onChange={(e) => updateSectionItem(idx, iIdx, 'name', e.target.value)}
                              className="input-base"
                            />
                            <input
                              placeholder="Role / Title"
                              value={item.role || ''}
                              onChange={(e) => updateSectionItem(idx, iIdx, 'role', e.target.value)}
                              className="input-base"
                            />
                            <button
                              type="button"
                              onClick={() => removeSectionItem(idx, iIdx)}
                              className="self-end p-2 text-[#DC2626] sm:self-center"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                          <input
                            placeholder="Short bio"
                            value={item.bio || ''}
                            onChange={(e) => updateSectionItem(idx, iIdx, 'bio', e.target.value)}
                            className="input-base"
                          />
                        </div>
                      ))}
                    </div>
                  )}

                  {sec.type === 'sponsors' && (
                    <div className="space-y-2 border-t border-slate-100 pt-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-700">Sponsors</span>
                        <button
                          type="button"
                          onClick={() =>
                            addSectionItem(idx, {
                              name: 'Sponsor Name',
                              tier: 'Silver Sponsor',
                              website: '',
                            })
                          }
                          className="text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8]"
                        >
                          + Add Sponsor
                        </button>
                      </div>
                      {(sec.items || []).map((item, iIdx) => (
                        <div key={iIdx} className="grid gap-2 rounded-lg bg-slate-50 p-3 sm:grid-cols-3">
                          <input
                            placeholder="Sponsor Name"
                            value={item.name || ''}
                            onChange={(e) => updateSectionItem(idx, iIdx, 'name', e.target.value)}
                            className="input-base"
                          />
                          <input
                            placeholder="Tier (e.g., Gold)"
                            value={item.tier || ''}
                            onChange={(e) => updateSectionItem(idx, iIdx, 'tier', e.target.value)}
                            className="input-base"
                          />
                          <div className="flex gap-1">
                            <input
                              placeholder="Website URL"
                              value={item.website || ''}
                              onChange={(e) =>
                                updateSectionItem(idx, iIdx, 'website', e.target.value)
                              }
                              className="input-base"
                            />
                            <button
                              type="button"
                              onClick={() => removeSectionItem(idx, iIdx)}
                              className="p-2 text-[#DC2626] hover:text-[#B91C1C]"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {sec.type === 'faq' && (
                    <div className="space-y-2 border-t border-slate-100 pt-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-700">FAQ Items</span>
                        <button
                          type="button"
                          onClick={() =>
                            addSectionItem(idx, { question: 'New question?', answer: 'Answer here.' })
                          }
                          className="text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8]"
                        >
                          + Add FAQ
                        </button>
                      </div>
                      {(sec.items || []).map((item, iIdx) => (
                        <div key={iIdx} className="space-y-2 rounded-lg bg-slate-50 p-3">
                          <div className="flex gap-2">
                            <input
                              placeholder="Question"
                              value={item.question || ''}
                              onChange={(e) =>
                                updateSectionItem(idx, iIdx, 'question', e.target.value)
                              }
                              className="input-base"
                            />
                            <button
                              type="button"
                              onClick={() => removeSectionItem(idx, iIdx)}
                              className="p-2 text-[#DC2626] hover:text-[#B91C1C]"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                          <input
                            placeholder="Answer"
                            value={item.answer || ''}
                            onChange={(e) => updateSectionItem(idx, iIdx, 'answer', e.target.value)}
                            className="input-base"
                          />
                        </div>
                      ))}
                    </div>
                  )}

                  {(sec.type === 'venue' || sec.type === 'contact') && (
                    <div className="space-y-2 border-t border-slate-100 pt-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-700">Details Rows</span>
                        <button
                          type="button"
                          onClick={() => addSectionItem(idx, { label: 'Label', value: '' })}
                          className="text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8]"
                        >
                          + Add Detail
                        </button>
                      </div>
                      {(sec.items || []).map((item, iIdx) => (
                        <div key={iIdx} className="flex flex-col gap-2 rounded-lg bg-[#F8FAFC] p-2.5 sm:flex-row">
                          <input
                            placeholder="Label (e.g., Email)"
                            value={item.label || ''}
                            onChange={(e) => updateSectionItem(idx, iIdx, 'label', e.target.value)}
                            className="input-base sm:w-1/3"
                          />
                          <input
                            placeholder="Value"
                            value={item.value || ''}
                            onChange={(e) => updateSectionItem(idx, iIdx, 'value', e.target.value)}
                            className="input-base flex-1"
                          />
                          <button
                            type="button"
                            onClick={() => removeSectionItem(idx, iIdx)}
                            className="self-end p-2 text-[#DC2626] sm:self-center"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {activeTab === 'theme' && (
            <div className="card space-y-6 p-6">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <Palette className="h-4 w-4 text-[#2563EB]" />
                  Color Theme Presets
                </h2>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {COLOR_PRESETS.map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() =>
                        setConfig({
                          ...config,
                          theme: { ...config.theme, ...preset },
                        })
                      }
                      className="flex items-center justify-between rounded-lg border border-slate-200 p-3 text-left transition-colors hover:border-[#2563EB]"
                    >
                      <span className="text-xs font-semibold text-slate-800">{preset.name}</span>
                      <div className="flex gap-1">
                        <span
                          className="h-4 w-4 rounded-full border"
                          style={{ backgroundColor: preset.primaryColor }}
                        />
                        <span
                          className="h-4 w-4 rounded-full border"
                          style={{ backgroundColor: preset.accentColor }}
                        />
                        <span
                          className="h-4 w-4 rounded-full border"
                          style={{ backgroundColor: preset.backgroundColor }}
                        />
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                {[
                  { key: 'primaryColor', label: 'Primary Color' },
                  { key: 'accentColor', label: 'Accent Color' },
                  { key: 'backgroundColor', label: 'Page Background' },
                  { key: 'surfaceColor', label: 'Card Surface' },
                  { key: 'textColor', label: 'Text Color' },
                ].map(({ key, label }) => (
                  <div key={key}>
                    <label className="mb-1 block text-xs font-medium text-slate-700">{label}</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={config.theme?.[key] || '#4F46E5'}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            theme: { ...config.theme, [key]: e.target.value },
                          })
                        }
                        className="h-9 w-11 cursor-pointer rounded border border-slate-300"
                      />
                      <input
                        type="text"
                        value={config.theme?.[key] || ''}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            theme: { ...config.theme, [key]: e.target.value },
                          })
                        }
                        className="input-base font-mono text-xs"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Font Family
                  </label>
                  <select
                    value={config.theme?.fontFamily || 'Inter'}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        theme: { ...config.theme, fontFamily: e.target.value },
                      })
                    }
                    className="input-base"
                  >
                    <option value="Inter">Inter (Modern Sans)</option>
                    <option value="Poppins">Poppins (Friendly Geometric)</option>
                    <option value="Space Grotesk">Space Grotesk (Tech & Bold)</option>
                    <option value="Playfair Display">Playfair Display (Editorial Serif)</option>
                    <option value="System">System Default</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Button Style
                  </label>
                  <select
                    value={config.theme?.buttonStyle || 'rounded'}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        theme: { ...config.theme, buttonStyle: e.target.value },
                      })
                    }
                    className="input-base"
                  >
                    <option value="rounded">Rounded Corners</option>
                    <option value="pill">Pill Shape</option>
                    <option value="square">Sharp Square</option>
                  </select>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Live Embedded Preview */}
        <div className="xl:col-span-5">
          <div className="sticky top-20 overflow-hidden rounded-xl border border-slate-300 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-100 px-4 py-2.5">
              <span className="text-xs font-semibold text-slate-700">Live Preview</span>
              <span className="font-mono text-[11px] text-slate-500">/event/{event.slug}</span>
            </div>
            <div className="max-h-[75vh] overflow-y-auto">
              <LandingPageRenderer event={event} config={config} isPreview />
            </div>
          </div>
        </div>
      </div>

      {/* Fullscreen Preview Modal */}
      {showPreviewModal && (
        <div className="fixed inset-0 z-50 flex flex-col bg-[#14213D]/80">
          <div className="flex items-center justify-between bg-[#14213D] px-6 py-3 text-white">
            <span className="truncate text-sm font-semibold">
              Full Page Preview — {config.heading || event.title}
            </span>
            <button
              type="button"
              onClick={() => setShowPreviewModal(false)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1.5 text-xs font-semibold hover:bg-white/25"
            >
              <X className="h-4 w-4" />
              Close Preview
            </button>
          </div>
          <div className="flex-1 overflow-y-auto">
            <LandingPageRenderer event={event} config={config} isPreview />
          </div>
        </div>
      )}
    </div>
  );
}
