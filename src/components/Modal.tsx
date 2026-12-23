import { useEffect, useId, useRef, type ReactNode } from "react";
import { useI18n } from "../lib/i18n";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  maxWidthClass?: string;
}

/**
 * Modal nativo `<dialog>` no estilo v5-dense (`GlossarioModal`).
 * Gerencia top-layer, foco, Esc e clique externo (light-dismiss) nativamente.
 */
export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  maxWidthClass = "w-[min(520px,92vw)]",
}: ModalProps) {
  const { t } = useI18n();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  if (!open) return null;

  const isOutside = (e: React.PointerEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog) return false;
    const r = dialog.getBoundingClientRect();
    return (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    );
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      onPointerDown={(e) => {
        pressedOutsideRef.current = isOutside(e);
      }}
      onPointerUp={(e) => {
        if (pressedOutsideRef.current && isOutside(e)) {
          dialogRef.current?.close();
        }
        pressedOutsideRef.current = false;
      }}
      className={`m-auto max-h-[84vh] ${maxWidthClass} overflow-auto rounded-[4px] border border-line-strong bg-surface p-0 text-ink`}
    >
      <div className="flex items-center justify-between gap-3 border-b border-line px-[16px] py-[10px]">
        <h1 id={titleId} className="m-0 text-[13px] font-semibold text-ink">
          {title}
        </h1>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          className="cursor-pointer rounded-[3px] border border-line bg-transparent px-2 py-[2px] text-[10.5px] text-ink-muted hover:bg-hover hover:text-ink"
        >
          {t.common.closeEsc}
        </button>
      </div>
      <div className="px-[16px] py-[14px]">{children}</div>
      {footer && (
        <div className="flex justify-end gap-2 border-t border-line bg-canvas px-[16px] py-[10px]">
          {footer}
        </div>
      )}
    </dialog>
  );
}
