import type { ReactNode } from "react";

/** Bloco canônico v5-dense: título 10px uppercase `--ink-faint` + slot à direita. */
export function Section({
  title,
  right,
  children,
  className = "",
}: {
  title: ReactNode;
  right?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`min-w-0 border-b border-line ${className}`}>
      <header className="flex flex-wrap items-baseline gap-2.5 px-[14px] pt-[7px] pb-[6px] max-[1400px]:px-[12px] max-[1400px]:pt-[5px] max-[1400px]:pb-[4px]">
        <h2 className="m-0 text-[10px] font-semibold tracking-[0.1em] uppercase text-ink-faint max-[1400px]:text-[9.5px]">
          {title}
        </h2>
        {right && (
          <div className="ml-auto flex flex-wrap items-center gap-2 text-[10.5px] font-normal tracking-normal normal-case text-ink-faint max-[1400px]:text-[9.5px] [&_b]:font-semibold [&_b]:text-ink-soft">
            {right}
          </div>
        )}
      </header>
      {children}
    </section>
  );
}
