import type { ReactNode } from "react";

/** Tabela canônica v5-dense: header sticky `--surface`, 27px/linha, hover `--hover`, sem zebra. */
export function DataTable({
  head,
  children,
  ariaLabel,
  className = "",
}: {
  head: ReactNode;
  children: ReactNode;
  ariaLabel: string;
  className?: string;
}) {
  return (
    <table aria-label={ariaLabel} className={`v5-table text-[12px] ${className}`}>
      <thead>{head}</thead>
      <tbody>{children}</tbody>
    </table>
  );
}
