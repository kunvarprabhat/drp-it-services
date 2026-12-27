'use client';

import { useState, FormEvent } from 'react';
import { SendIcon } from '@/components/Icons';
import { subscribeNewsletter } from '@/services/contactService';

export default function NewsletterForm() {
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  async function handleSubscribe(e: FormEvent) {
    e.preventDefault();
    setMsg(null);
    try {
      const res = await subscribeNewsletter(email);
      setMsg(res.message);
      setEmail('');
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Subscription failed.');
    }
  }

  return (
    <div>
      <form onSubmit={handleSubscribe} className="mt-3 flex gap-2">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your email"
          className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-base text-white placeholder-slate-500 outline-none focus:border-[#3b8fd4] sm:text-sm"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#e8533d] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#d6432e]"
        >
          <SendIcon className="h-3.5 w-3.5" />
          Join
        </button>
      </form>
      {msg && <p className="mt-2 text-xs text-[#3b8fd4]">{msg}</p>}
    </div>
  );
}
