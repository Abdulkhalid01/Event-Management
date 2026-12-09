import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, Save, Ticket, Trash2 } from 'lucide-react';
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
    <form onSubmit={handleSave} className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link
            to={`/events/${id}/manage`}
            className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-lg font-bold text-slate-900">Ticket Categories & Capacity</h1>
            <p className="text-xs text-slate-500">
              All passes are free. Configure registration windows and seat limits.
            </p>
          </div>
        </div>

        <button type="submit" disabled={saving} className="btn-primary">
          <Save className="h-4 w-4" />
          {saving ? 'Saving...' : 'Save Tickets & Limits'}
        </button>
      </div>

      {/* Overall Capacity Card */}
      <div className="card p-6">
        <div className="grid gap-4 sm:grid-cols-3 sm:items-end">
          <div>
            <label htmlFor="maxReg" className="mb-1 block text-sm font-medium text-slate-700">
              Maximum Event Registration Limit
            </label>
            <input
              id="maxReg"
              type="number"
              min={Math.max(1, event.totalRegistrations || 0)}
              value={maxRegistrations}
              onChange={(e) => setMaxRegistrations(e.target.value)}
              className="input-base"
              required
            />
          </div>
          <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
            <span className="block font-semibold text-slate-900">
              {event.totalRegistrations} / {maxRegistrations}
            </span>
            Confirmed registrations vs max event limit
          </div>
          <div className="rounded-lg bg-indigo-50 p-3 text-xs text-indigo-700">
            <span className="block font-semibold">{totalCategoryQuantity} total seats</span>
            Sum across all ticket categories
          </div>
        </div>
      </div>

      {/* Categories List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <Ticket className="h-4 w-4 text-indigo-600" />
            Free Ticket Categories
          </h2>
          <button type="button" onClick={addCategory} className="btn-secondary py-2 text-xs">
            <Plus className="h-3.5 w-3.5" />
            Add Ticket Category
          </button>
        </div>

        {categories.map((cat, idx) => (
          <div key={cat._id || idx} className="card space-y-4 p-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-3">
                <span className="text-sm font-bold text-slate-900">
                  {cat.name || `Category #${idx + 1}`}
                </span>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                  Free
                </span>
                <span className="text-xs text-slate-500">
                  {cat.soldCount} registered • {Math.max(0, (Number(cat.quantity) || 0) - cat.soldCount)}{' '}
                  remaining
                </span>
              </div>

              <button
                type="button"
                onClick={() => removeCategory(idx)}
                className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                title="Remove ticket category"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Category Name <span className="text-rose-500">*</span>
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
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Quantity <span className="text-rose-500">*</span>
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
              <label className="mb-1 block text-xs font-medium text-slate-600">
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
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Registration Start Date & Time <span className="text-rose-500">*</span>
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
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Registration End Date & Time <span className="text-rose-500">*</span>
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
