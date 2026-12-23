import type { ReactNode } from "react";

/** Faixa de métricas v5-dense: duas metades separadas por `--line` e células por `--line-soft`. */
export function Strip({ left, right }: { left: ReactNode; right: ReactNode }) {
  return (
    <div className="grid grid-cols-1 border-b border-line lg:grid-cols-2">
      <div className="flex min-w-0 divide-x divide-line-soft">{left}</div>
      <div className="flex min-w-0 divide-x divide-line-soft border-t border-line lg:border-t-0 lg:border-l lg:border-line">
        {right}
      </div>
    </div>
  );
}
