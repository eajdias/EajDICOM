import { useI18n } from "../lib/i18n";

interface PaginationProps {
  total: number;
  pageSize: number;
  /** Índice zero-based da página. */
  page: number;
  onPageChange: (page: number) => void;
}

/** Paginador no padrão `.pager` do zscan-omnichannel v5-dense. */
export function Pagination({ total, pageSize, page, onPageChange }: PaginationProps) {
  const { t, fmtInt } = useI18n();
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(0, page), pageCount - 1);
  const start = total === 0 ? 0 : safePage * pageSize + 1;
  const end = Math.min(total, safePage * pageSize + pageSize);

  const btnCls =
    "cursor-pointer rounded-[3px] border border-line bg-transparent px-2.5 py-[2px] text-[11px] text-ink-muted " +
    "hover:bg-hover hover:text-ink disabled:cursor-not-allowed disabled:border-line disabled:bg-surface-2 disabled:text-ink-faint";

  return (
    <div className="flex items-center gap-3 text-[11px] text-ink-faint">
      <span className="num">
        {total === 0
          ? t.pagination.empty
          : t.pagination.range(
              fmtInt(start),
              fmtInt(end),
              fmtInt(total),
              safePage + 1,
              pageCount,
            )}
      </span>
      {pageCount > 1 && (
        <span className="ml-auto flex gap-1">
          <button
            type="button"
            className={btnCls}
            onClick={() => onPageChange(safePage - 1)}
            disabled={safePage === 0}
          >
            {t.pagination.prev}
          </button>
          <button
            type="button"
            className={btnCls}
            onClick={() => onPageChange(safePage + 1)}
            disabled={safePage >= pageCount - 1}
          >
            {t.pagination.next}
          </button>
        </span>
      )}
    </div>
  );
}
