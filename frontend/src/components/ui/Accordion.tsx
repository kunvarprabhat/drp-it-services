export interface AccordionItem {
  id: string;
  question: string;
  answer: string;
}

export default function Accordion({ items }: { items: AccordionItem[] }) {
  return (
    <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
      {items.map((item) => (
        <details key={item.id} className="accordion-item group px-5 py-4">
          <summary className="focus-ring flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-4 rounded-md py-1.5 text-sm font-semibold text-slate-900 select-none">
            <span>{item.question}</span>
            <span
              aria-hidden="true"
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-100 text-xs font-bold text-slate-700 transition-transform duration-200 group-open:rotate-45 group-open:bg-[#e8533d]/10 group-open:text-[#e8533d]"
            >
              +
            </span>
          </summary>
          <div className="accordion-content">
            <div className="overflow-hidden">
              <p className="pt-2.5 text-sm leading-relaxed text-slate-600">
                {item.answer}
              </p>
            </div>
          </div>
        </details>
      ))}
    </div>
  );
}
