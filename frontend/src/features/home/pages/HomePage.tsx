import { Suspense } from 'react';
import WebsiteLayout from '@/layouts/WebsiteLayout';
import RevealOnScroll from '@/components/RevealOnScroll';
import HeroSection from '@/features/home/components/HeroSection';
import TrustComplianceStrip from '@/features/home/components/TrustComplianceStrip';
import AboutPreview from '@/features/home/components/AboutPreview';
import ServicesOverview from '@/features/services/components/ServicesOverview';
import TechnologyStack from '@/features/home/components/TechnologyStack';
import IndustriesOverview from '@/features/home/components/IndustriesOverview';
import PortfolioShowcase from '@/features/home/components/PortfolioShowcase';
import WorkProcess from '@/features/home/components/WorkProcess';
import PricingSection from '@/features/home/components/PricingSection';
import WhyChooseUs from '@/features/home/components/WhyChooseUs';
import QuoteEstimator from '@/features/home/components/QuoteEstimator';
import CallToAction from '@/components/CallToAction';
import ContactPreview from '@/features/home/components/ContactPreview';
import {
  PORTFOLIO_DATA,
  PRICING_DATA,
  SERVICES_DATA,
} from '@/data/websiteData';
import {
  fetchPortfolio,
  fetchPricing,
  fetchServices,
} from '@/services/websiteService';

async function ServicesLoader() {
  const { services, fromApi } = await fetchServices();
  return <ServicesOverview services={services} fromApi={fromApi} />;
}

async function DynamicSectionsLoader() {
  const [projects, tiers] = await Promise.all([
    fetchPortfolio(),
    fetchPricing(),
  ]);
  return (
    <>
      <PortfolioShowcase projects={projects} />
      <WorkProcess />
      <PricingSection tiers={tiers} />
    </>
  );
}

export default function HomePage() {
  return (
    <WebsiteLayout>
      <HeroSection />
      <TrustComplianceStrip />
      <RevealOnScroll>
        <AboutPreview />
      </RevealOnScroll>

      <Suspense
        fallback={<ServicesOverview services={SERVICES_DATA} fromApi={false} />}
      >
        <ServicesLoader />
      </Suspense>

      <RevealOnScroll>
        <TechnologyStack />
      </RevealOnScroll>
      <RevealOnScroll>
        <IndustriesOverview />
      </RevealOnScroll>

      <Suspense
        fallback={
          <>
            <PortfolioShowcase projects={PORTFOLIO_DATA} />
            <WorkProcess />
            <PricingSection tiers={PRICING_DATA} />
          </>
        }
      >
        <DynamicSectionsLoader />
      </Suspense>

      <RevealOnScroll>
        <WhyChooseUs />
      </RevealOnScroll>
      <RevealOnScroll>
        <QuoteEstimator />
      </RevealOnScroll>
      <CallToAction />
      <ContactPreview />
    </WebsiteLayout>
  );
}
