import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { fetchEventById, saveRegistrationFormSchema } from '../../services/eventService';
import { getErrorMessage } from '../../services/api';
import { LoadingState } from '../../components/LoadingState';
import { DynamicFieldInput } from '../../components/DynamicFieldInput';

const FIELD_TYPES = [
  { value: 'short_text', label: 'Short Text' },
  { value: 'long_text', label: 'Long Text' },
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Phone' },
  { value: 'number', label: 'Number' },
  { value: 'dropdown', label: 'Dropdown' },
  { value: 'radio', label: 'Radio Buttons' },
  { value: 'checkbox', label: 'Checkbox' },
  { value: 'date', label: 'Date' },
];

const TYPES_WITH_OPTIONS = new Set(['dropdown', 'radio', 'checkbox']);

export function FormBuilderPage() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [fields, setFields] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [previewValues, setPreviewValues] = useState({});

  useEffect(() => {
    fetchEventById(id)
      .then((ev) => {
        setEvent(ev);
        setFields(ev.registrationFormSchema || []);
      })
      .catch((err) => toast.error(getErrorMessage(err, 'Failed to load form builder.')))
      .finally(() => setLoading(false));
  }, [id]);

  const addField = (type = 'short_text') => {
    const typeLabel = FIELD_TYPES.find((t) => t.value === type)?.label || 'Field';
    const newField = {
      id: `fld_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      label: `New ${typeLabel}`,
      type,
      required: false,
      placeholder: '',
      options: TYPES_WITH_OPTIONS.has(type) ? ['Option 1', 'Option 2'] : [],
    };
    setFields((prev) => [...prev, newField]);
  };

  const updateField = (index, key, value) => {
    setFields((prev) => {
      const next = [...prev];
      const updated = { ...next[index], [key]: value };
      if (key === 'type' && TYPES_WITH_OPTIONS.has(value) && (!updated.options || updated.options.length === 0)) {
        updated.options = ['Option 1', 'Option 2'];
      }
      if (key === 'type' && !TYPES_WITH_OPTIONS.has(value)) {
        updated.options = [];
      }
      next[index] = updated;
      return next;
    });
  };

  const moveField = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= fields.length) return;
    setFields((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const removeField = (index) => {
    if (fields.length <= 1) {
      toast.error('At least one registration field is required.');
      return;
    }
    setFields((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    for (const f of fields) {
      if (!f.label.trim()) {
        toast.error('Every field must have a label.');
        return;
      }
      if ((f.type === 'dropdown' || f.type === 'radio') && (!f.options || f.options.filter(Boolean).length === 0)) {
        toast.error(`Field "${f.label}" requires at least one option.`);
        return;
      }
    }

    const cleanedFields = fields.map((f) => ({
      ...f,
      label: f.label.trim(),
      options: (f.options || []).map((o) => o.trim()).filter(Boolean),
    }));

    setSaving(true);
    try {
      const updated = await saveRegistrationFormSchema(id, cleanedFields);
      setFields(updated.registrationFormSchema);
      toast.success('Registration form schema saved!');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save registration form.'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState message="Loading Registration Form Builder..." />;
  if (!event) return null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link
            to={`/events/${id}/manage`}
            className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-lg font-bold text-slate-900">Dynamic Registration Form Builder</h1>
            <p className="text-xs text-slate-500">{event.title}</p>
          </div>
        </div>

        <button type="button" onClick={handleSave} disabled={saving} className="btn-primary">
          <Save className="h-4 w-4" />
          {saving ? 'Saving...' : 'Save Form Schema'}
        </button>
      </div>

      {/* Add Field Toolbar */}
      <div className="card p-4">
        <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Add Custom Field
        </p>
        <div className="flex flex-wrap gap-2">
          {FIELD_TYPES.map((ft) => (
            <button
              key={ft.value}
              type="button"
              onClick={() => addField(ft.value)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
            >
              <Plus className="h-3.5 w-3.5" />
              {ft.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Field Editors */}
        <div className="space-y-4 lg:col-span-7">
          {fields.map((field, idx) => (
            <div key={field.id} className="card space-y-4 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                    #{idx + 1}
                  </span>
                  <span className="text-sm font-semibold text-slate-900">{field.label || 'Untitled'}</span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => moveField(idx, -1)}
                    disabled={idx === 0}
                    className="rounded border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-30"
                    title="Move Up"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveField(idx, 1)}
                    disabled={idx === fields.length - 1}
                    className="rounded border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-30"
                    title="Move Down"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeField(idx)}
                    className="rounded border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                    title="Remove Field"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Field Label <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={field.label}
                    onChange={(e) => updateField(idx, 'label', e.target.value)}
                    className="input-base"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">Field Type</label>
                  <select
                    value={field.type}
                    onChange={(e) => updateField(idx, 'type', e.target.value)}
                    className="input-base"
                  >
                    {FIELD_TYPES.map((ft) => (
                      <option key={ft.value} value={ft.value}>
                        {ft.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Placeholder / Helper Text
                  </label>
                  <input
                    type="text"
                    value={field.placeholder || ''}
                    onChange={(e) => updateField(idx, 'placeholder', e.target.value)}
                    className="input-base"
                    placeholder="Optional placeholder..."
                  />
                </div>

                <div className="flex items-end pb-2">
                  <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={Boolean(field.required)}
                      onChange={(e) => updateField(idx, 'required', e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    Required field
                  </label>
                </div>
              </div>

              {TYPES_WITH_OPTIONS.has(field.type) && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-700">
                      Options {field.type === 'checkbox' ? '(leave empty for single checkbox)' : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateField(idx, 'options', [
                          ...(field.options || []),
                          `Option ${(field.options?.length || 0) + 1}`,
                        ])
                      }
                      className="text-xs font-semibold text-indigo-600 hover:text-indigo-500"
                    >
                      + Add Option
                    </button>
                  </div>

                  <div className="space-y-2">
                    {(field.options || []).map((opt, optIdx) => (
                      <div key={optIdx} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={opt}
                          onChange={(e) => {
                            const nextOpts = [...field.options];
                            nextOpts[optIdx] = e.target.value;
                            updateField(idx, 'options', nextOpts);
                          }}
                          className="input-base bg-white"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateField(
                              idx,
                              'options',
                              field.options.filter((_, i) => i !== optIdx)
                            )
                          }
                          className="p-2 text-rose-500 hover:text-rose-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Live Form Preview */}
        <div className="lg:col-span-5">
          <div className="card sticky top-20 p-6">
            <div className="mb-4 border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">Public Form Preview</h2>
              <p className="text-xs text-slate-500">
                Visitors will see these exact fields in this order.
              </p>
            </div>

            <div className="space-y-4">
              {fields.map((field) => (
                <DynamicFieldInput
                  key={field.id}
                  field={field}
                  value={previewValues[field.id]}
                  onChange={(val) => setPreviewValues((prev) => ({ ...prev, [field.id]: val }))}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
