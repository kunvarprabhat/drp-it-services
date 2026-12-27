import type { Metadata } from 'next';
import PortfolioPage from '@/features/portfolio/pages/PortfolioPage';

export const metadata: Metadata = {
  title: 'Portfolio & Engineering Blueprints',
  description:
    'Explore DRP IT Services engineering blueprints across enterprise ERPs, healthcare portals, e-commerce storefronts, and WhatsApp automation.',
  openGraph: {
    title: 'Engineering Blueprints & Delivered Systems | DRP IT Services',
    description:
      'Interactive case studies with architecture node diagrams, security highlights, and technology stacks.',
    type: 'website',
  },
};

export default function Page() {
  return <PortfolioPage />;
}
