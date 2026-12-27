import Link from 'next/link';
import { notFound } from 'next/navigation';
import WebsiteLayout from '@/layouts/WebsiteLayout';
import CallToAction from '@/components/CallToAction';
import { BLOG_DATA } from '@/data/websiteData';
import { WEBSITE_ROUTES } from '@/routes/routes';

export default function BlogDetailsPage({ slug }: { slug: string }) {
  const post = BLOG_DATA.find((item) => item.slug === slug);
  if (!post) notFound();

  return (
    <WebsiteLayout>
      <article className="bg-white py-16">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <Link
            href={WEBSITE_ROUTES.blog}
            className="text-sm font-semibold text-[#2b7bba] hover:underline"
          >
            ← Back to Blog
          </Link>
          <div className="mt-6 flex items-center gap-3 text-xs font-semibold text-slate-500">
            <span className="rounded bg-[#e8533d]/10 px-2.5 py-0.5 text-[#e8533d]">
              {post.category}
            </span>
            <span>{post.date}</span>
            <span>• {post.readTime}</span>
          </div>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            {post.title}
          </h1>
          <p className="mt-3 text-sm font-medium text-slate-500">By {post.author}</p>

          <div className="mt-8 space-y-5 border-t border-slate-200 pt-8 text-base leading-relaxed text-slate-700">
            {post.content.map((para, i) => (
              <p key={i}>{para}</p>
            ))}
          </div>
        </div>
      </article>

      <CallToAction />
    </WebsiteLayout>
  );
}
