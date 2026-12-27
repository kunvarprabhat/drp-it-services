'use client';

import { useState } from 'react';
import { CalendarIcon, WhatsAppIcon } from '@/components/Icons';
import { COMPANY_INFO } from '@/data/websiteData';

const TIME_SLOTS = [
  '10:30 AM – 11:00 AM IST',
  '02:00 PM – 02:30 PM IST',
  '05:00 PM – 05:30 PM IST',
];

export default function DiscoveryCallCard() {
  const [slot, setSlot] = useState(TIME_SLOTS[0]);

  const bookingUrl = `https://wa.me/${COMPANY_INFO.whatsapp}?text=${encodeURIComponent(
    `Hi DRP IT Services! I would like to book a 15-min discovery call for: ${slot}.`
  )}`;

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-6">
      <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
        <CalendarIcon className="h-4 w-4 text-[#2b7bba]" />
        <span>Book a 15-Min Discovery Call</span>
      </div>
      <p className="mt-1.5 text-xs text-slate-600">
        Pick a preferred time slot to confirm directly with our engineering lead on WhatsApp.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {TIME_SLOTS.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setSlot(item)}
            className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
              slot === item
                ? 'border-[#3b8fd4] bg-[#3b8fd4]/10 font-semibold text-[#2b7bba]'
                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
            }`}
          >
            {item}
          </button>
        ))}
      </div>
      <a
        href={bookingUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#2b7bba] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#236599]"
      >
        <WhatsAppIcon className="h-4 w-4" />
        Confirm Slot on WhatsApp
      </a>
    </div>
  );
}
