import type { ReactNode } from "react";

interface FieldProps {
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}

export const V5_INPUT_CLASS =
  "w-full rounded-[3px] border border-line bg-canvas px-2.5 py-[5px] text-[12px] " +
  "text-ink placeholder:text-ink-faint focus:border-accent focus:outline-none disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-ink-faint";

export const V5_BTN_PRIMARY =
  "inline-flex cursor-pointer items-center gap-1.5 rounded-[3px] border border-accent bg-accent px-3 py-[4px] " +
  "text-[11px] font-semibold text-canvas hover:opacity-90 disabled:cursor-not-allowed disabled:border-line disabled:bg-surface-2 disabled:text-ink-faint";

export const V5_BTN_SECONDARY =
  "inline-flex cursor-pointer items-center gap-1.5 rounded-[3px] border border-line bg-transparent px-2.5 py-[4px] " +
  "text-[11px] text-ink-muted hover:bg-hover hover:text-ink disabled:cursor-not-allowed disabled:border-line disabled:bg-surface-2 disabled:text-ink-faint";

export const V5_BTN_DANGER =
  "inline-flex cursor-pointer items-center gap-1.5 rounded-[3px] border border-bad/50 bg-transparent px-2.5 py-[4px] " +
  "text-[11px] text-bad hover:bg-hover disabled:cursor-not-allowed disabled:opacity-50";

/** Campo de formulário compacto no padrão v5-dense. */
export function Field({ label, hint, error, children }: FieldProps) {
  return (
    <label className="block min-w-0">
      <span className="block text-[10px] font-semibold tracking-[0.08em] uppercase text-ink-muted">
        {label}
      </span>
      {hint && !error && (
        <span className="mt-0.5 block text-[10.5px] leading-[1.35] text-ink-faint">{hint}</span>
      )}
      {error && (
        <span className="mt-0.5 block text-[10.5px] leading-[1.35] text-bad">{error}</span>
      )}
      <div className="mt-1">{children}</div>
    </label>
  );
}
