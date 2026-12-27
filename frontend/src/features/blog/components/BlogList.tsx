'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { BlogPost } from '@/types/website';
import { WEBSITE_ROUTES } from '@/routes/routes';

export default function BlogList({ posts }: { posts: BlogPost[] }) {
  const categories = ['All', ...Array.from(new Set(posts.map((p) => p.category)))];
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [query, setQuery] = useState('');

  const filtered = posts.filter((post) => {
    const matchesCat =
      selectedCategory === 'All' || post.category === selectedCategory;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      post.title.toLowerCase().includes(q) ||
      post.excerpt.toLowerCase().includes(q);
    return matchesCat && matchesQuery;
  });

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                selectedCategory === cat
                  ? 'bg-[#e8533d] text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:border-[#3b8fd4]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search articles..."
          aria-label="Search blog articles"
          className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-[#3b8fd4] md:w-64"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="mt-10 rounded-xl border border-slate-200 bg-slate-50 p-10 text-center">
          <p className="text-sm font-semibold text-slate-800">
            No articles matched your search.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              setQuery('');
            }}
            className="mt-3 text-xs font-semibold text-[#e8533d] hover:underline"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {filtered.map((post) => (
            <article
              key={post.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/50 p-6 transition hover:bg-white hover:shadow-md"
            >
              <div>
                <div className="flex items-center gap-3 text-xs font-semibold text-slate-500">
                  <span className="rounded bg-[#e8533d]/10 px-2.5 py-0.5 text-[#e8533d]">
                    {post.category}
                  </span>
                  <span>{post.date}</span>
                  <span>• {post.readTime}</span>
                </div>
                <h2 className="mt-4 text-xl font-bold text-slate-900">
                  <Link
                    href={WEBSITE_ROUTES.blogDetails(post.slug)}
                    className="hover:text-[#e8533d]"
                  >
                    {post.title}
                  </Link>
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {post.excerpt}
                </p>
              </div>
              <Link
                href={WEBSITE_ROUTES.blogDetails(post.slug)}
                className="mt-6 inline-flex items-center text-sm font-semibold text-[#2b7bba] hover:underline"
              >
                Read article →
              </Link>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
