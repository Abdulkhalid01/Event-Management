import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  ArrowDown,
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
      <div className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-lg font-bold text-[#14213D]">Dynamic Registration Form Builder</h1>
          <p className="text-xs text-[#64748B]">{event.title}</p>
        </div>

        <button type="button" onClick={handleSave} disabled={saving} className="btn-primary">
          <Save className="h-4 w-4" />
          {saving ? 'Saving...' : 'Save Form Schema'}
        </button>
      </div>

      {/* Add Field Toolbar */}
      <div className="card p-4">
        <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#64748B]">
          Add Custom Field
        </p>
        <div className="flex flex-wrap gap-2">
          {FIELD_TYPES.map((ft) => (
            <button
              key={ft.value}
              type="button"
              onClick={() => addField(ft.value)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#1E293B] transition-colors hover:border-[#2563EB] hover:bg-[#EFF6FF] hover:text-[#2563EB]"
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
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold text-[#64748B]">
                    #{idx + 1}
                  </span>
                  <span className="text-sm font-semibold text-[#1E293B]">{field.label || 'Untitled'}</span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => moveField(idx, -1)}
                    disabled={idx === 0}
                    className="rounded border border-slate-200 p-1.5 text-[#64748B] hover:bg-slate-50 hover:text-[#1E293B] disabled:opacity-30"
                    title="Move Up"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveField(idx, 1)}
                    disabled={idx === fields.length - 1}
                    className="rounded border border-slate-200 p-1.5 text-[#64748B] hover:bg-slate-50 hover:text-[#1E293B] disabled:opacity-30"
                    title="Move Down"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeField(idx)}
                    className="rounded border border-red-200 p-1.5 text-[#DC2626] hover:bg-red-50"
                    title="Remove Field"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#64748B]">
                    Field Label <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    type="text"
                    value={field.label}
                    onChange={(e) => updateField(idx, 'label', e.target.value)}
                    className={`input-base ${!field.label.trim() ? 'input-error' : ''}`}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-[#64748B]">Field Type</label>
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
                  <label className="mb-1 block text-xs font-medium text-[#64748B]">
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
                  <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-[#1E293B]">
                    <input
                      type="checkbox"
                      checked={Boolean(field.required)}
                      onChange={(e) => updateField(idx, 'required', e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-[#2563EB] focus:ring-[#2563EB]"
                    />
                    Required field
                  </label>
                </div>
              </div>

              {TYPES_WITH_OPTIONS.has(field.type) && (
                <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#1E293B]">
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
                      className="text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8]"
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
                          className="p-2 text-[#DC2626] hover:text-[#B91C1C]"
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
              <h2 className="text-base font-bold text-[#14213D]">Public Form Preview</h2>
              <p className="text-xs text-[#64748B]">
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
