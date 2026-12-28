export interface ErpStatusBadgeProps {
  active: boolean;
  activeLabel?: string;
  inactiveLabel?: string;
}

export default function ErpStatusBadge({
  active,
  activeLabel = 'Active',
  inactiveLabel = 'Inactive',
}: ErpStatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ${
        active
          ? 'border border-emerald-200 bg-emerald-50 text-emerald-700'
          : 'border border-slate-200 bg-slate-100 text-slate-600'
      }`}
    >
      {active ? activeLabel : inactiveLabel}
    </span>
  );
}
