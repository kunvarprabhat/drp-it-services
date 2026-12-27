import Link from 'next/link';
import WebsiteLayout from '@/layouts/WebsiteLayout';
import { WEBSITE_ROUTES } from '@/routes/routes';

export default function NotFoundPage() {
  return (
    <WebsiteLayout>
      <section className="bg-white py-24 text-center">
        <div className="mx-auto max-w-xl px-4">
          <p className="text-sm font-bold uppercase tracking-wider text-[#e8533d]">404</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Page Not Found
          </h1>
          <p className="mt-3 text-base text-slate-600">
            The page you are looking for does not exist or has been moved.
          </p>
          <Link
            href={WEBSITE_ROUTES.home}
            className="mt-8 inline-flex rounded-lg bg-[#e8533d] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#d6432e]"
          >
            Back to Home
          </Link>
        </div>
      </section>
    </WebsiteLayout>
  );
}
