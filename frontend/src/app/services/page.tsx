import type { Metadata } from 'next';
import ServicesPage from '@/features/services/pages/ServicesPage';

export const metadata: Metadata = {
  title: 'Services — Web, Mobile, Cloud, Automation & Consulting',
  description:
    'Explore DRP IT Services capabilities including Web & Mobile Apps, Cloud & DevOps, AI & WhatsApp Automation, E-Commerce, and Dedicated Tech Teams.',
  openGraph: {
    title: 'Services | DRP IT Services',
    description:
      'End-to-end engineering, cloud, automation, and digital growth services built for reliability.',
    type: 'website',
  },
};

export default function Page() {
  return <ServicesPage />;
}
