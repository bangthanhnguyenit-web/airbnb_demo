import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationBarProps {
  pageIndex: number;
  pageSize: number;
  totalRow: number;
  onPageChange: (page: number) => void;
}

export function PaginationBar({
  pageIndex,
  pageSize,
  totalRow,
  onPageChange,
}: PaginationBarProps) {
  const totalPages = Math.max(1, Math.ceil(totalRow / pageSize));
  if (totalPages <= 1) return null;

  const pages: number[] = [];
  const start = Math.max(1, pageIndex - 2);
  const end = Math.min(totalPages, pageIndex + 2);
  for (let i = start; i <= end; i += 1) {
    pages.push(i);
  }

  return (
    <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
      <button
        type="button"
        disabled={pageIndex <= 1}
        onClick={() => onPageChange(pageIndex - 1)}
        className="flex h-9 w-9 items-center justify-center rounded-full border border-neutral-300 text-neutral-700 transition hover:bg-neutral-100 disabled:opacity-40"
        aria-label="Trang trước"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>

      {start > 1 && (
        <>
          <button
            type="button"
            onClick={() => onPageChange(1)}
            className="h-9 min-w-9 rounded-full border border-neutral-200 px-3 text-sm font-medium hover:bg-neutral-100"
          >
            1
          </button>
          {start > 2 && <span className="px-1 text-neutral-400">...</span>}
        </>
      )}

      {pages.map((page) => (
        <button
          key={page}
          type="button"
          onClick={() => onPageChange(page)}
          className={`h-9 min-w-9 rounded-full px-3 text-sm font-semibold transition ${
            page === pageIndex
              ? 'bg-neutral-900 text-white'
              : 'border border-neutral-200 text-neutral-700 hover:bg-neutral-100'
          }`}
        >
          {page}
        </button>
      ))}

      {end < totalPages && (
        <>
          {end < totalPages - 1 && <span className="px-1 text-neutral-400">...</span>}
          <button
            type="button"
            onClick={() => onPageChange(totalPages)}
            className="h-9 min-w-9 rounded-full border border-neutral-200 px-3 text-sm font-medium hover:bg-neutral-100"
          >
            {totalPages}
          </button>
        </>
      )}

      <button
        type="button"
        disabled={pageIndex >= totalPages}
        onClick={() => onPageChange(pageIndex + 1)}
        className="flex h-9 w-9 items-center justify-center rounded-full border border-neutral-300 text-neutral-700 transition hover:bg-neutral-100 disabled:opacity-40"
        aria-label="Trang sau"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}

