import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  itemLabel?: string;
}

export function Pagination({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  itemLabel = 'items',
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1).filter((p) => {
    if (totalPages <= 7) return true;
    return p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1;
  });

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-6 mt-6 border-t border-[#EDE3DC]"
    >
      <p className="text-xs text-[#8A7770] tabular-nums">
        Showing {startItem}–{endItem} of {totalItems} {itemLabel}
      </p>

      <div className="flex items-center gap-1.5 flex-wrap">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          disabled={currentPage <= 1}
          aria-label="Previous page"
          className="inline-flex items-center gap-1 px-3 py-1.5 bg-white border border-[#EDE3DC] rounded-md text-xs font-medium text-[#633D3D] hover:bg-[#F7EFE8] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>Prev</span>
        </button>

        {pages.map((page, idx) => {
          const prevPage = pages[idx - 1];
          const showEllipsis = prevPage !== undefined && page - prevPage > 1;
          const active = page === currentPage;

          return (
            <span key={page} className="inline-flex items-center gap-1.5">
              {showEllipsis && <span className="px-1 text-xs text-[#8A7770]">…</span>}
              <button
                type="button"
                onClick={() => onPageChange(page)}
                aria-current={active ? 'page' : undefined}
                className={`min-w-[32px] h-8 px-2.5 rounded-md text-xs font-medium tabular-nums transition-colors ${
                  active
                    ? 'bg-[#633D3D] text-[#FFF9F3]'
                    : 'bg-white border border-[#EDE3DC] text-[#633D3D] hover:bg-[#F7EFE8]'
                }`}
              >
                {page}
              </button>
            </span>
          );
        })}

        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          disabled={currentPage >= totalPages}
          aria-label="Next page"
          className="inline-flex items-center gap-1 px-3 py-1.5 bg-white border border-[#EDE3DC] rounded-md text-xs font-medium text-[#633D3D] hover:bg-[#F7EFE8] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
        >
          <span>Next</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </nav>
  );
}
