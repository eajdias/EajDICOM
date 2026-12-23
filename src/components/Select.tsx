import { ChevronDown } from "lucide-react";
import type { ReactNode, SelectHTMLAttributes } from "react";

interface SelectProps
  extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "className"> {
  className?: string;
  children: ReactNode;
}

/** Dropdown escuro alinhado aos tokens v5-dense. */
export function Select({ className = "", children, ...rest }: SelectProps) {
  return (
    <div className={`relative inline-block ${className}`}>
      <select
        {...rest}
        className={
          "w-full cursor-pointer appearance-none rounded-[3px] border border-line bg-canvas " +
          "py-[5px] pr-6 pl-2.5 text-[12px] text-ink " +
          "focus:border-accent focus:outline-none disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-ink-faint"
        }
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute top-1/2 right-1.5 size-3.5 -translate-y-1/2 text-ink-faint"
        aria-hidden
      />
    </div>
  );
}
