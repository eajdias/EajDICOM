import { Modal } from "../Modal";
import { useI18n } from "../../lib/i18n";

export function GlossarioModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useI18n();

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t.glossary.title}
      maxWidthClass="w-[min(780px,92vw)]"
    >
      <p className="m-0 mb-3 text-[11.5px] text-ink-muted">
        {t.glossary.subtitle}
      </p>
      <dl className="m-0 grid grid-cols-1 gap-x-4 gap-y-[8px] sm:grid-cols-[136px_1fr]">
        {t.glossary.items.map((item) => (
          <div key={item.term} className="contents">
            <dt className="mono text-[11.5px] font-semibold text-accent">
              {item.term}
            </dt>
            <dd className="m-0 text-[12px] text-ink-soft">{item.def}</dd>
          </div>
        ))}
      </dl>
    </Modal>
  );
}
