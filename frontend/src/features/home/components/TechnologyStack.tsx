const TECH_ITEMS = [
  'Next.js & React',
  'TypeScript',
  'Node.js & Express',
  'PostgreSQL',
  'Tailwind CSS',
  'AWS & Docker',
  'WhatsApp & CRM APIs',
  'Razorpay & Stripe',
];

export default function TechnologyStack() {
  return (
    <section className="border-y border-slate-200 bg-white py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#2b7bba]">
              Technology Stack
            </p>
            <h2 className="mt-1 text-2xl font-bold text-slate-900">
              Proven Tools We Build With
            </h2>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {TECH_ITEMS.map((tech) => (
              <span
                key={tech}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-[#3b8fd4] hover:bg-white hover:text-[#2b7bba]"
              >
                {tech}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
