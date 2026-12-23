export interface SegOption<T extends string = string> {
  id: T;
  label: string;
}

/** Alternador segmentado v5-dense com bordas unidas e `--line-strong` ativo. */
export function SegToggle<T extends string = string>({
  options,
  value,
  onChange,
  ariaLabel,
  compact = false,
}: {
  options: ReadonlyArray<SegOption<T>>;
  value: T;
  onChange: (id: T) => void;
  ariaLabel: string;
  compact?: boolean;
}) {
  return (
    <span role="group" aria-label={ariaLabel} className="inline-flex">
      {options.map((o) => {
        const pressed = value === o.id;
        return (
          <button
            key={o.id}
            type="button"
            aria-pressed={pressed}
            onClick={() => onChange(o.id)}
            className={`cursor-pointer border font-normal tracking-normal normal-case first:rounded-l-[3px] last:rounded-r-[3px] ${
              compact ? "px-[7px] pt-[1px] pb-[2px] text-[10px]" : "px-[9px] py-[3px] text-[10.5px]"
            } ${
              pressed
                ? "relative z-10 border-line-strong bg-surface-2 text-ink"
                : "border-line border-r-0 bg-transparent text-ink-muted last:border-r hover:text-ink"
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </span>
  );
}
