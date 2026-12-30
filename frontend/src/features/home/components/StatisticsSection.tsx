import { StaggerGroup, StaggerItem } from '@/components/motion/MotionPrimitives';
import { COMPANY_INFO } from '@/data/websiteData';

export default function StatisticsSection() {
  return (
    <StaggerGroup className="mt-8 grid grid-cols-2 gap-6 border-t border-slate-200 pt-7 sm:mt-10 sm:grid-cols-4 sm:pt-8">
      {COMPANY_INFO.stats.map((stat) => (
        <StaggerItem key={stat.label}>
          <div className="text-3xl font-bold text-slate-900">{stat.value}</div>
          <div className="mt-1 text-sm text-slate-500">{stat.label}</div>
        </StaggerItem>
      ))}
    </StaggerGroup>
  );
}
