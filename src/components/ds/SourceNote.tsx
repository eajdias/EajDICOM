import type { ReactNode } from "react";

export function SourceNote({ children }: { children: ReactNode }) {
  return <p className="mt-1 mb-0 text-[10.5px] leading-[1.4] text-ink-faint">{children}</p>;
}
