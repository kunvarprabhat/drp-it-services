import type { ServiceItem } from '@/types/website';
import ServiceCard from '@/features/services/components/ServiceCard';

export default function ServicesGrid({ services }: { services: ServiceItem[] }) {
  return (
    <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {services.map((service) => (
        <ServiceCard key={service.id} service={service} />
      ))}
    </div>
  );
}
