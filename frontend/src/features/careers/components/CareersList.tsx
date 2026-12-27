'use client';

import { useState } from 'react';
import type { CareerOpening } from '@/types/website';
import CareerApplyModal from '@/features/careers/components/CareerApplyModal';

export default function CareersList({ jobs }: { jobs: CareerOpening[] }) {
  const [selectedJob, setSelectedJob] = useState<CareerOpening | null>(null);

  return (
    <>
      <div className="mx-auto max-w-5xl space-y-4 px-4 sm:px-6 lg:px-8">
        {jobs.map((job) => (
          <div
            key={job.id}
            className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center"
          >
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-[#2b7bba]">
                {job.department}
              </span>
              <h2 className="mt-1 text-lg font-bold text-slate-900">{job.title}</h2>
              <p className="mt-1 text-sm text-slate-500">
                {job.location} • {job.type} • {job.experience}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedJob(job)}
              className="inline-flex shrink-0 items-center justify-center rounded-lg bg-[#e8533d] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#d6432e]"
            >
              Apply Now
            </button>
          </div>
        ))}
      </div>

      {selectedJob && (
        <CareerApplyModal job={selectedJob} onClose={() => setSelectedJob(null)} />
      )}
    </>
  );
}
