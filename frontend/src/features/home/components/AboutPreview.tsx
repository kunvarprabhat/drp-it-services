import Link from 'next/link';
import { WEBSITE_ROUTES } from '@/routes/routes';

export default function AboutPreview() {
  return (
    <section className="border-b border-slate-200 bg-slate-50 py-10 sm:py-12 lg:py-14">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
        <div className="lg:col-span-7">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#e8533d]">
            Who We Are
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            One Dedicated Engineering &amp; Digital Partner
          </h2>
          <p className="mt-4 text-base leading-relaxed text-slate-600">
            DRP IT Services brings custom web &amp; mobile engineering, cloud infrastructure, and
            business process automation together—so you work with one accountable team from day one.
          </p>
          <Link
            href={WEBSITE_ROUTES.aboutUs}
            className="mt-6 inline-flex items-center text-sm font-semibold text-[#2b7bba] hover:underline"
          >
            Learn more about DRP IT Services →
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-4 lg:col-span-5">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="text-sm font-bold text-slate-900">Clean Architecture</div>
            <p className="mt-1 text-xs text-slate-600">
              Modular TypeScript, React, and Node.js systems built for long-term maintainability.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="text-sm font-bold text-slate-900">Transparent Delivery</div>
            <p className="mt-1 text-xs text-slate-600">
              Weekly milestone demos, direct communication, and clear documentation.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
