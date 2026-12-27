'use client';

export default function ProjectCategoryFilter({
  categories,
  selected,
  onSelect,
}: {
  categories: string[];
  selected: string;
  onSelect: (category: string) => void;
}) {
  return (
    <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label="Filter projects by category">
      {categories.map((cat) => (
        <button
          key={cat}
          type="button"
          onClick={() => onSelect(cat)}
          className={`rounded-full px-4 py-2 text-sm font-medium transition ${
            selected === cat
              ? 'bg-[#e8533d] text-white shadow-sm'
              : 'border border-slate-200 bg-white text-slate-700 hover:border-[#3b8fd4] hover:text-[#3b8fd4]'
          }`}
        >
          {cat}
        </button>
      ))}
    </div>
  );
}
