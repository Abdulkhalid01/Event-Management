const STATUS_STYLES = {
  Published: 'bg-green-50 text-[#16A34A] border-green-200',
  Pending: 'bg-amber-50 text-amber-700 border-amber-200',
  Draft: 'bg-amber-50 text-amber-700 border-amber-200',
  Unpublished: 'bg-slate-100 text-[#64748B] border-slate-200',
  Cancelled: 'bg-red-50 text-[#DC2626] border-red-200',
  Confirmed: 'bg-green-50 text-[#16A34A] border-green-200',
  Active: 'bg-green-50 text-[#16A34A] border-green-200',
  Inactive: 'bg-red-50 text-[#DC2626] border-red-200',
};

export function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style}`}>
      {status}
    </span>
  );
}
