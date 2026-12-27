import WebsiteLayout from '@/layouts/WebsiteLayout';
import CallToAction from '@/components/CallToAction';
import BlogList from '@/features/blog/components/BlogList';
import { BLOG_DATA } from '@/data/websiteData';

export default function BlogPage() {
  return (
    <WebsiteLayout>
      <section className="border-b border-slate-200 bg-slate-50 py-12 sm:py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-sm font-semibold uppercase tracking-wide text-[#2b7bba]">
            Insights &amp; Engineering Notes
          </p>
          <h1 className="mt-3 max-w-3xl text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            DRP IT Services Blog
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-slate-600">
            Practical guides on software architecture, business automation, and digital growth.
          </p>
        </div>
      </section>

      <section className="bg-white py-12 sm:py-16 lg:py-24">
        <BlogList posts={BLOG_DATA} />
      </section>

      <CallToAction />
    </WebsiteLayout>
  );
}
