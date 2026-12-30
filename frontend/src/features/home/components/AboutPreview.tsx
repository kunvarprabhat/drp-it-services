import Image from 'next/image';
import Link from 'next/link';
import { LinkedInIcon } from '@/components/Icons';
import { SITE_CONFIG } from '@/lib/site-config';
import { WEBSITE_ROUTES } from '@/routes/routes';

export default function AboutPreview() {
  return (
    <section className="relative overflow-hidden border-b border-slate-200 bg-slate-50/45 py-7 sm:py-8 lg:py-10">
      <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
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

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-sm font-bold text-slate-900">Clean Architecture</div>
              <p className="mt-1 text-xs text-slate-600">
                Modular TypeScript, React, and Node.js systems built for long-term maintainability.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-sm font-bold text-slate-900">Transparent Delivery</div>
              <p className="mt-1 text-xs text-slate-600">
                Weekly milestone demos, direct communication, and clear documentation.
              </p>
            </div>
          </div>

          <Link
            href={WEBSITE_ROUTES.aboutUs}
            className="mt-6 inline-flex items-center text-sm font-semibold text-[#2b7bba] hover:underline"
          >
            Learn more about DRP IT Services →
          </Link>
        </div>

        {/* Leadership / Founder Card */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#2b7bba]">
                Leadership / Founder
              </span>
              <a
                href={SITE_CONFIG.founder.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${SITE_CONFIG.founder.name} on LinkedIn`}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:border-[#3b8fd4] hover:bg-[#3b8fd4]/10 hover:text-[#2b7bba]"
              >
                <LinkedInIcon className="h-4 w-4" />
              </a>
            </div>

            <div className="mt-4 flex items-center gap-4">
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full border border-slate-200 bg-slate-50">
                <Image
                  src={SITE_CONFIG.founder.avatar}
                  alt={SITE_CONFIG.founder.name}
                  fill
                  sizes="64px"
                  className="object-contain p-1.5"
                />
              </div>
              <div className="min-w-0">
                <h3 className="truncate text-lg font-bold text-slate-900">
                  {SITE_CONFIG.founder.name}
                </h3>
                <p className="text-xs font-semibold text-[#e8533d]">
                  {SITE_CONFIG.founder.title}
                </p>
              </div>
            </div>

            <p className="mt-4 line-clamp-2 text-sm leading-relaxed text-slate-600">
              {SITE_CONFIG.founder.bio}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
