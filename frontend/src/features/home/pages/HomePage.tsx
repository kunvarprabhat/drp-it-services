import WebsiteLayout from '@/layouts/WebsiteLayout';
import RevealOnScroll from '@/components/RevealOnScroll';
import HeroSection from '@/features/home/components/HeroSection';
import TrustComplianceStrip from '@/features/home/components/TrustComplianceStrip';
import AboutPreview from '@/features/home/components/AboutPreview';
import ServicesOverview from '@/features/services/components/ServicesOverview';
import TechnologyStack from '@/features/home/components/TechnologyStack';
import IndustriesOverview from '@/features/home/components/IndustriesOverview';
import PortfolioShowcase from '@/features/home/components/PortfolioShowcase';
import ClientTestimonials from '@/features/home/components/ClientTestimonials';
import WorkProcess from '@/features/home/components/WorkProcess';
import PricingSection from '@/features/home/components/PricingSection';
import FaqSection from '@/features/home/components/FaqSection';
import WhyChooseUs from '@/features/home/components/WhyChooseUs';
import ComparisonSection from '@/features/home/components/ComparisonSection';
import QuoteEstimator from '@/features/home/components/QuoteEstimator';
import FreeAuditBanner from '@/features/home/components/FreeAuditBanner';
import ContactPreview from '@/features/home/components/ContactPreview';
import {
  fetchPortfolio,
  fetchPricing,
  fetchServices,
} from '@/services/websiteService';
import { TESTIMONIALS_DATA } from '@/data/websiteData';

export default async function HomePage() {
  const [{ services, fromApi }, projects, tiers] = await Promise.all([
    fetchServices(),
    fetchPortfolio(),
    fetchPricing(),
  ]);

  return (
    <WebsiteLayout>
      <HeroSection />
      <TrustComplianceStrip />
      <RevealOnScroll>
        <AboutPreview />
      </RevealOnScroll>

      <ServicesOverview services={services} fromApi={fromApi} />

      <RevealOnScroll>
        <TechnologyStack />
      </RevealOnScroll>
      <RevealOnScroll>
        <IndustriesOverview />
      </RevealOnScroll>

      <PortfolioShowcase projects={projects} />
      <ClientTestimonials testimonials={TESTIMONIALS_DATA} />
      <WorkProcess />
      <PricingSection tiers={tiers} />
      <FaqSection />

      <RevealOnScroll>
        <WhyChooseUs />
      </RevealOnScroll>
      <ComparisonSection />
      <RevealOnScroll>
        <QuoteEstimator />
      </RevealOnScroll>
      <FreeAuditBanner />
      <ContactPreview />
    </WebsiteLayout>
  );
}
