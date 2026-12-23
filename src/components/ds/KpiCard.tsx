import type { ReactNode } from "react";
import type { StatusTone } from "./StatusText";

export type ValueTone = StatusTone | "ok-lt" | "accent";

const DOT: Record<StatusTone, string> = {
  ok: "bg-ok",
  warn: "bg-warn",
  bad: "bg-bad",
  none: "bg-ink-faint",
};

const VAL: Record<ValueTone, string> = {
  ok: "text-ok",
  "ok-lt": "text-ok-lt",
  accent: "text-accent",
  warn: "text-warn",
  bad: "text-bad",
  none: "text-ink",
};

export interface KpiCardProps {
  label: string;
  value: string | null;
  unit?: string;
  sub?: ReactNode;
  tone?: StatusTone;
  valueTone?: ValueTone;
  hint?: string;
  onClick?: () => void;
  pressed?: boolean;
}

/** Célula de métrica da faixa v5-dense. */
export function KpiCard({
  label,
  value,
  unit,
  sub,
  tone = "none",
  valueTone,
  hint,
  onClick,
  pressed,
}: KpiCardProps) {
  const resolvedValueTone: ValueTone = valueTone ?? (tone === "ok" ? "none" : tone);
  return (
    <div
      className={`min-w-0 flex-1 px-[14px] py-[7px] max-[1400px]:px-[10px] max-[1400px]:py-[5px] ${
        onClick ? "cursor-pointer hover:bg-hover" : ""
      } ${pressed ? "bg-surface shadow-[inset_0_-2px_0_var(--accent)]" : ""}`}
      title={hint}
      role={onClick ? "button" : undefined}
      aria-pressed={onClick ? Boolean(pressed) : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
    >
      <div
        className={`flex items-center gap-[5px] text-[9.5px] tracking-[0.09em] uppercase max-[1400px]:text-[9px] ${
          pressed ? "text-ink" : "text-ink-faint"
        }`}
      >
        <span aria-hidden className={`inline-block h-[5px] w-[5px] flex-none rounded-full ${DOT[tone]}`} />
        <span className="truncate">{label}</span>
      </div>
      <div
        className={`num mt-[3px] truncate text-[19px] leading-[1.15] tracking-[-0.02em] max-[1400px]:text-[15px] ${VAL[resolvedValueTone]}`}
      >
        {value === null || value === "" ? "—" : value}
        {unit && <small className="ml-[4px] text-[10px] tracking-normal text-ink-muted">{unit}</small>}
      </div>
      {sub && (
        <div className="mt-[1px] truncate text-[10.5px] whitespace-nowrap text-ink-muted max-[1400px]:text-[9.5px]">
          {sub}
        </div>
      )}
    </div>
  );
}
