const PILLARS = [
  {
    title: 'Single Partner, Zero Friction',
    desc: 'Instead of coordinating multiple agencies, get engineering, cloud, automation, and growth aligned in one team.',
  },
  {
    title: 'Modern Scalable Stack',
    desc: 'Built on Next.js, React, Node.js, TypeScript, and cloud-native infrastructure designed for speed and reliability.',
  },
  {
    title: 'Transparent Execution',
    desc: 'Clear milestones, weekly demos, clean code ownership, and dedicated post-launch support.',
  },
];

export default function WhyChooseUs() {
  return (
    <section id="solutions" className="bg-white py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#e8533d]">
            Why DRP IT Services
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Engineered for Speed, Clarity &amp; Long-Term Reliability
          </h2>
          <p className="mt-3 text-base text-slate-600">
            Built to take your idea from concept to production—and scale it continuously.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {PILLARS.map((item, idx) => (
            <div
              key={item.title}
              className="rounded-xl border border-slate-200 border-t-4 border-t-[#e8533d] bg-slate-50/50 p-6 shadow-xs transition hover:bg-white hover:shadow-md"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-900 text-sm font-bold text-white">
                0{idx + 1}
              </div>
              <h3 className="mt-4 text-lg font-bold text-slate-900">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
