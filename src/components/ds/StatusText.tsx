export type StatusTone = "ok" | "warn" | "bad" | "none";

const DOT: Record<StatusTone, string> = {
  ok: "bg-ok",
  warn: "bg-warn",
  bad: "bg-bad",
  none: "bg-ink-faint",
};

const TEXT: Record<StatusTone, string> = {
  ok: "text-ok",
  warn: "text-warn",
  bad: "text-bad",
  none: "text-ink-faint",
};

/** Veredito v5-dense: ponto de 5 px + rótulo colorido pelo mesmo tom. */
export function StatusText({ tone, label }: { tone: StatusTone; label: string }) {
  return (
    <span className={`inline-flex items-center gap-[5px] text-[11px] whitespace-nowrap ${TEXT[tone]}`}>
      <span aria-hidden className={`inline-block h-[5px] w-[5px] flex-none rounded-full ${DOT[tone]}`} />
      {label}
    </span>
  );
}
