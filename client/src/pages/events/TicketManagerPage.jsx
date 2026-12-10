import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Plus, Save, Ticket, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { fetchEventById, saveTicketCategories } from '../../services/eventService';
import { getErrorMessage } from '../../services/api';
import { LoadingState } from '../../components/LoadingState';
import { toInputDateTimeLocal } from '../../utils/formatters';

export function TicketManagerPage() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [maxRegistrations, setMaxRegistrations] = useState(100);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    fetchEventById(id)
      .then((ev) => {
        setEvent(ev);
        setMaxRegistrations(ev.maxRegistrations || 100);
        setCategories(
          (ev.ticketCategories || []).map((cat) => ({
            _id: cat._id,
            name: cat.name,
            description: cat.description || '',
            quantity: cat.quantity,
            soldCount: cat.soldCount || 0,
            startDate: toInputDateTimeLocal(cat.startDate),
            endDate: toInputDateTimeLocal(cat.endDate),
          }))
        );
      })
      .catch((err) => toast.error(getErrorMessage(err, 'Failed to load ticket categories.')))
      .finally(() => setLoading(false));
  }, [id]);

  const addCategory = () => {
    const now = new Date();
    const nextMonth = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    setCategories((prev) => [
      ...prev,
      {
        name: 'VIP Pass',
        description: '',
        quantity: 50,
        soldCount: 0,
        startDate: toInputDateTimeLocal(now),
        endDate: toInputDateTimeLocal(nextMonth),
      },
    ]);
  };

  const updateCategory = (index, key, value) => {
    setCategories((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [key]: value };
      return next;
    });
  };

  const removeCategory = (index) => {
    const target = categories[index];
    if (target.soldCount > 0) {
      toast.error(`Cannot remove "${target.name}" because ${target.soldCount} ticket(s) are already registered.`);
      return;
    }
    if (categories.length <= 1) {
      toast.error('At least one ticket category is required.');
      return;
    }
    setCategories((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setValidationError('');

    const minEventLimit = Math.max(1, event.totalRegistrations || 0);
    if (Number(maxRegistrations) < minEventLimit) {
      const msg = `Maximum event limit must be at least ${minEventLimit}.`;
      setValidationError(msg);
      toast.error(msg);
      return;
    }

    for (const cat of categories) {
      if (!cat.name.trim()) {
        const msg = 'Every ticket category must have a name.';
        setValidationError(msg);
        toast.error(msg);
        return;
      }
      if (Number(cat.quantity) < Math.max(1, cat.soldCount || 0)) {
        const msg = `"${cat.name}" quantity cannot be less than already registered (${cat.soldCount}).`;
        setValidationError(msg);
        toast.error(msg);
        return;
      }
      if (new Date(cat.endDate) < new Date(cat.startDate)) {
        const msg = `"${cat.name}" registration end date must be after start date.`;
        setValidationError(msg);
        toast.error(msg);
        return;
      }
    }

    setSaving(true);
    try {
      const payload = {
        maxRegistrations: Number(maxRegistrations),
        ticketCategories: categories.map((c) => ({
          ...(c._id ? { _id: c._id } : {}),
          name: c.name.trim(),
          description: c.description.trim(),
          quantity: Number(c.quantity),
          startDate: new Date(c.startDate).toISOString(),
          endDate: new Date(c.endDate).toISOString(),
        })),
      };
      const updated = await saveTicketCategories(id, payload);
      setEvent(updated);
      setMaxRegistrations(updated.maxRegistrations);
      setCategories(
        updated.ticketCategories.map((cat) => ({
          _id: cat._id,
          name: cat.name,
          description: cat.description || '',
          quantity: cat.quantity,
          soldCount: cat.soldCount || 0,
          startDate: toInputDateTimeLocal(cat.startDate),
          endDate: toInputDateTimeLocal(cat.endDate),
        }))
      );
      toast.success('Ticket categories & capacity updated!');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save ticket categories.'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState message="Loading ticket configuration..." />;
  if (!event) return null;

  const totalCategoryQuantity = categories.reduce((sum, c) => sum + (Number(c.quantity) || 0), 0);

  return (
    <form onSubmit={handleSave} className="mx-auto max-w-4xl space-y-6" noValidate>
      <div className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-lg font-bold text-[#14213D]">Ticket Categories & Capacity</h1>
          <p className="text-xs text-[#64748B]">
            All passes are free. Configure registration windows and seat limits.
          </p>
        </div>

        <button type="submit" disabled={saving} className="btn-primary">
          <Save className="h-4 w-4" />
          {saving ? 'Saving...' : 'Save Tickets & Limits'}
        </button>
      </div>

      {validationError && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-[#DC2626]">
          {validationError}
        </div>
      )}

      {/* Overall Capacity Card */}
      <div className="card p-6">
        <div className="grid gap-4 sm:grid-cols-3 sm:items-end">
          <div>
            <label htmlFor="maxReg" className="mb-1 block text-sm font-medium text-[#1E293B]">
              Maximum Event Registration Limit
            </label>
            <input
              id="maxReg"
              type="number"
              min={Math.max(1, event.totalRegistrations || 0)}
              value={maxRegistrations}
              onChange={(e) => {
                setMaxRegistrations(e.target.value);
                setValidationError('');
              }}
              className="input-base"
              required
            />
          </div>
          <div className="rounded-lg bg-[#F8FAFC] p-3 text-xs text-[#64748B]">
            <span className="block font-semibold text-[#1E293B]">
              {event.totalRegistrations} / {maxRegistrations}
            </span>
            Confirmed registrations vs max event limit
          </div>
          <div className="rounded-lg bg-[#EFF6FF] p-3 text-xs text-[#2563EB]">
            <span className="block font-semibold">{totalCategoryQuantity} total seats</span>
            Sum across all ticket categories
          </div>
        </div>
      </div>

      {/* Categories List */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-semibold text-[#14213D]">
            <Ticket className="h-4 w-4 text-[#2563EB]" />
            Free Ticket Categories
          </h2>
          <button type="button" onClick={addCategory} className="btn-secondary py-2 text-xs">
            <Plus className="h-3.5 w-3.5" />
            Add Ticket Category
          </button>
        </div>

        {categories.map((cat, idx) => (
          <div key={cat._id || idx} className="card space-y-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-sm font-bold text-[#1E293B]">
                  {cat.name || `Category #${idx + 1}`}
                </span>
                <span className="rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-semibold text-[#16A34A]">
                  Free
                </span>
                <span className="text-xs text-[#64748B]">
                  {cat.soldCount} registered • {Math.max(0, (Number(cat.quantity) || 0) - cat.soldCount)}{' '}
                  remaining
                </span>
              </div>

              <button
                type="button"
                onClick={() => removeCategory(idx)}
                className="rounded-lg border border-red-200 p-1.5 text-[#DC2626] transition-colors hover:bg-red-50"
                title="Remove ticket category"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#64748B]">
                  Category Name <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={cat.name}
                  onChange={(e) => updateCategory(idx, 'name', e.target.value)}
                  placeholder="e.g., General Pass, Student Pass, VIP Pass"
                  className="input-base"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#64748B]">
                  Quantity <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  type="number"
                  required
                  min={Math.max(1, cat.soldCount)}
                  value={cat.quantity}
                  onChange={(e) => updateCategory(idx, 'quantity', e.target.value)}
                  className="input-base"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#64748B]">
                Description (Optional)
              </label>
              <input
                type="text"
                value={cat.description}
                onChange={(e) => updateCategory(idx, 'description', e.target.value)}
                placeholder="What does this pass include?"
                className="input-base"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#64748B]">
                  Registration Start Date & Time <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  type="datetime-local"
                  required
                  value={cat.startDate}
                  onChange={(e) => updateCategory(idx, 'startDate', e.target.value)}
                  className="input-base"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#64748B]">
                  Registration End Date & Time <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  type="datetime-local"
                  required
                  value={cat.endDate}
                  onChange={(e) => updateCategory(idx, 'endDate', e.target.value)}
                  className="input-base"
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </form>
  );
}
