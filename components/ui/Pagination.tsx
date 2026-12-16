"use client";

/** 1, [2], 3, 4, 5, …, 12 style windowed pagination -- stays compact for large result sets. */
function pageWindow(current: number, total: number): (number | 'ellipsis')[] {
  if (total <= 1) return [1];
  const delta = 1;
  const middle: number[] = [];
  for (let i = Math.max(2, current - delta); i <= Math.min(total - 1, current + delta); i++) {
    middle.push(i);
  }
  const pages: (number | 'ellipsis')[] = [1];
  if (middle.length > 0 && middle[0] > 2) pages.push('ellipsis');
  pages.push(...middle);
  if (middle.length > 0 && middle[middle.length - 1] < total - 1) pages.push('ellipsis');
  pages.push(total);
  return pages;
}

export default function Pagination({ page, totalPages, onChange }: { page: number; totalPages: number; onChange: (page: number) => void }) {
  if (totalPages <= 1) return null;

  const pillBase =
    'focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary focus-visible:outline-offset-2 transition-colors disabled:opacity-35 disabled:cursor-not-allowed';

  return (
    <nav aria-label="Product results pages" className="mt-10 flex items-center justify-center gap-1.5 flex-wrap">
      <button
        type="button"
        onClick={() => onChange(page - 1)}
        disabled={page === 1}
        aria-label="Previous page"
        className={`${pillBase} px-4 py-2 rounded-full border border-outline-variant/50 text-[11px] font-semibold uppercase tracking-wider text-primary hover:border-secondary hover:text-secondary disabled:hover:border-outline-variant/50 disabled:hover:text-primary`}
      >
        Previous
      </button>

      {pageWindow(page, totalPages).map((p, i) =>
        p === 'ellipsis' ? (
          <span key={`ellipsis-${i}`} className="px-1.5 text-on-surface-variant select-none" aria-hidden="true">
            &hellip;
          </span>
        ) : (
          <button
            key={p}
            type="button"
            onClick={() => onChange(p)}
            aria-current={p === page ? 'page' : undefined}
            aria-label={`Page ${p}`}
            className={`${pillBase} w-9 h-9 rounded-full text-[12.5px] font-semibold ${
              p === page
                ? 'bg-primary text-surface'
                : 'border border-outline-variant/50 text-primary hover:border-secondary hover:text-secondary'
            }`}
          >
            {p}
          </button>
        )
      )}

      <button
        type="button"
        onClick={() => onChange(page + 1)}
        disabled={page === totalPages}
        aria-label="Next page"
        className={`${pillBase} px-4 py-2 rounded-full border border-outline-variant/50 text-[11px] font-semibold uppercase tracking-wider text-primary hover:border-secondary hover:text-secondary disabled:hover:border-outline-variant/50 disabled:hover:text-primary`}
      >
        Next
      </button>
    </nav>
  );
}
