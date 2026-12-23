import { useMemo, useState, type ReactNode } from "react";
import type { McpStatus, ScpStatus } from "../../lib/api";
import { useI18n, type Locale } from "../../lib/i18n";
import { buildSections, sectionForPage, type PageId } from "../../lib/navigation";
import { SegToggle } from "../ds/SegToggle";
import { StatusText } from "../ds/StatusText";
import { Footer } from "./Footer";
import { GlossarioModal } from "./GlossarioModal";
import { SectionBar, SubBar } from "./SectionBar";

const LOCALE_OPTIONS: ReadonlyArray<{ id: Locale; label: string }> = [
  { id: "pt-BR", label: "PT-BR" },
  { id: "en", label: "EN" },
];

export function Shell({
  currentPage,
  onNavigate,
  version,
  pingResult,
  scp,
  mcp,
  children,
}: {
  currentPage: PageId;
  onNavigate: (page: PageId) => void;
  version: string | null;
  pingResult: string;
  scp: ScpStatus | null;
  mcp: McpStatus | null;
  children: ReactNode;
}) {
  const { locale, setLocale, t } = useI18n();
  const [glossOpen, setGlossOpen] = useState(false);

  const sections = useMemo(() => buildSections(t), [t]);
  const currentSection = useMemo(
    () => sectionForPage(sections, currentPage),
    [sections, currentPage],
  );

  const scpListening = Boolean(scp?.listening && scp.bind_port !== null);
  const scpLabel = scpListening
    ? `${scp!.ae_title}:${scp!.bind_port}`
    : t.topbar.scpOff;

  const mcpBadge = useMemo(() => {
    if (!mcp || mcp.state === "disabled") {
      return { tone: "none" as const, label: t.topbar.mcpOff };
    }
    if (mcp.state === "running") {
      return { tone: "ok" as const, label: `MCP :${mcp.bind_port}` };
    }
    return { tone: "bad" as const, label: t.topbar.mcpFail };
  }, [mcp, t]);

  return (
    <div className="flex min-h-screen flex-col bg-canvas pb-[24px] text-ink">
      <header className="sticky top-0 z-30">
        {/* Topbar 42px */}
        <div className="flex h-[42px] items-stretch gap-3 border-b border-line bg-surface px-[14px]">
          <button
            type="button"
            onClick={() => onNavigate("overview")}
            className="mono cursor-pointer self-center border-0 bg-transparent p-0 text-[12px] tracking-[0.04em]"
          >
            <b className="font-bold text-accent">EAJ</b>
            <i className="not-italic text-ink-faint">\</i>DICOM
          </button>
          {version && (
            <span
              title={`EajDICOM v${version}`}
              className="mono hidden self-center rounded-[2px] border border-line px-[5px] text-[10px] text-ink-faint sm:inline"
            >
              v{version}
            </span>
          )}

          <nav aria-label={t.nav.mainAria} className="hidden h-full min-w-0 md:flex">
            <SectionBar
              sections={sections}
              current={currentSection}
              onSelect={(sec) => onNavigate(sec.defaultPage)}
            />
          </nav>

          <select
            aria-label={t.nav.sectionSelectAria}
            className="self-center rounded-[3px] border border-line bg-canvas px-1.5 py-0.5 text-[11px] text-ink md:hidden"
            value={currentSection.id}
            onChange={(e) => {
              const sec = sections.find((s) => s.id === e.target.value);
              if (sec) onNavigate(sec.defaultPage);
            }}
          >
            {sections.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>

          <span className="flex-1" />

          {/* Live SCP / MCP telemetry pills */}
          <div className="hidden items-center gap-3 self-center lg:flex">
            <button
              type="button"
              onClick={() => onNavigate("settings")}
              className="mono cursor-pointer border-0 bg-transparent p-0 hover:opacity-85"
            >
              <StatusText tone={scpListening ? "ok" : "bad"} label={scpLabel} />
            </button>
            <span aria-hidden className="h-3 w-px bg-line" />
            <button
              type="button"
              onClick={() => onNavigate("mcp")}
              className="mono cursor-pointer border-0 bg-transparent p-0 hover:opacity-85"
            >
              <StatusText tone={mcpBadge.tone} label={mcpBadge.label} />
            </button>
          </div>

          {/* Language toggle PT-BR | EN */}
          <div className="flex items-center self-center">
            <SegToggle
              compact
              ariaLabel={t.nav.langAria}
              options={LOCALE_OPTIONS}
              value={locale}
              onChange={setLocale}
            />
          </div>
        </div>

        {/* Subbar 32px */}
        <div className="flex min-h-[32px] flex-wrap items-stretch gap-3 border-b border-line bg-canvas px-[14px]">
          <SubBar
            subs={currentSection.subs}
            value={currentPage}
            ctx={currentSection.ctx}
            onSelect={onNavigate}
          />
          <div className="ml-auto hidden items-center gap-2 self-center text-[10.5px] text-ink-faint sm:flex">
            <span className="mono">{scpLabel}</span>
          </div>
        </div>
      </header>

      <main className="min-h-0 flex-1">{children}</main>

      <Footer
        version={version}
        ipcStatus={pingResult}
        scpLabel={scpLabel}
        onOpenGlossary={() => setGlossOpen(true)}
      />

      <GlossarioModal open={glossOpen} onClose={() => setGlossOpen(false)} />
    </div>
  );
}
