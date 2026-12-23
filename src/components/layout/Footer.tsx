import { useI18n } from "../../lib/i18n";

export function Footer({
  version,
  ipcStatus,
  scpLabel,
  onOpenGlossary,
}: {
  version: string | null;
  ipcStatus: string;
  scpLabel: string;
  onOpenGlossary: () => void;
}) {
  const { t } = useI18n();

  return (
    <footer className="fixed right-0 bottom-0 left-0 z-[15] flex h-[24px] items-center gap-4 border-t border-line bg-canvas px-[14px] text-[10.5px] whitespace-nowrap text-ink-faint">
      <span>
        <b className="font-semibold text-ink-muted">EAJDICOM</b> · {t.footer.role}
        {version ? ` · v${version}` : ""}
      </span>
      <span className="ml-auto hidden min-w-0 overflow-hidden text-ellipsis lg:inline">
        {t.footer.sourcesLabel} <code className="text-ink-soft">config.json</code> ·{" "}
        <code className="text-ink-soft">peers.json</code> ·{" "}
        <code className="text-ink-soft">store.sqlite</code> ·{" "}
        <code className="text-ink-soft">worklist.sqlite</code>
      </span>
      <span className="ml-auto overflow-hidden text-ellipsis lg:ml-0">
        <span className="mono">{scpLabel}</span> · {t.footer.ipcLabel}:{" "}
        <span className="mono text-ink-soft">{ipcStatus}</span> ·{" "}
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={onOpenGlossary}
          className="cursor-pointer border-0 bg-transparent p-0 text-[10.5px] text-ink-muted underline hover:text-ink"
        >
          {t.footer.definitions}
        </button>
      </span>
    </footer>
  );
}
