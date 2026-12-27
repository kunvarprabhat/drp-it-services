import { COMPANY_INFO } from '@/data/websiteData';

export default function StatisticsSection() {
  return (
    <div className="mt-14 grid grid-cols-2 gap-6 border-t border-slate-200 pt-10 sm:grid-cols-4">
      {COMPANY_INFO.stats.map((stat) => (
        <div key={stat.label}>
          <div className="text-3xl font-bold text-slate-900">{stat.value}</div>
          <div className="mt-1 text-sm text-slate-500">{stat.label}</div>
        </div>
      ))}
    </div>
  );
}
