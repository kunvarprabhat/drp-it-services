import type { ReactNode } from 'react';
import WebsiteHeader from '@/components/WebsiteHeader';
import WebsiteFooter from '@/components/WebsiteFooter';
import ProjectAssistant from '@/components/ui/ProjectAssistant';
import SmoothScrollProvider from '@/components/SmoothScrollProvider';
import SectionGridBackdrop from '@/components/ui/SectionGridBackdrop';
import MobileStickyCta from '@/components/layout/MobileStickyCta';
import NewYearCelebration from '@/components/ui/NewYearCelebration';
import FestivalCelebration from '@/components/ui/FestivalCelebration';

export default function WebsiteLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col">
      <div className="pointer-events-none fixed inset-0 z-0 bg-white">
        <SectionGridBackdrop />
      </div>
      <div className="relative z-10 flex min-h-screen flex-col">
        <SmoothScrollProvider />
        <NewYearCelebration />
        <FestivalCelebration />
        <WebsiteHeader />
        <main className="page-enter flex-1">{children}</main>
        <WebsiteFooter />
        <ProjectAssistant />
        <MobileStickyCta />
      </div>
    </div>
  );
}
