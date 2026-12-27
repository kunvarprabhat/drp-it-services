import { StaggerGroup, StaggerItem } from '@/components/motion/MotionPrimitives';
import type { ServiceItem } from '@/types/website';
import ServiceCard from '@/features/services/components/ServiceCard';

export default function ServicesGrid({ services }: { services: ServiceItem[] }) {
  return (
    <StaggerGroup className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {services.map((service) => (
        <StaggerItem key={service.id} className="flex">
          <ServiceCard service={service} />
        </StaggerItem>
      ))}
    </StaggerGroup>
  );
}
