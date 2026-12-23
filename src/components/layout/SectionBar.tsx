import type { NavSection, PageId, SubTab } from "../../lib/navigation";
import { useI18n } from "../../lib/i18n";

/** Abas horizontais de seção da topbar v5-dense (setas/Home/End). */
export function SectionBar({
  sections,
  current,
  onSelect,
}: {
  sections: NavSection[];
  current: NavSection;
  onSelect: (section: NavSection) => void;
}) {
  const { t } = useI18n();

  function onKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    const idx = sections.findIndex((s) => s.id === current.id);
    if (idx < 0) return;
    let next = idx;
    if (e.key === "ArrowRight") next = (idx + 1) % sections.length;
    else if (e.key === "ArrowLeft") next = (idx - 1 + sections.length) % sections.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = sections.length - 1;
    else return;
    e.preventDefault();
    const target = sections[next];
    if (target) {
      onSelect(target);
      const btn = document.getElementById(`secao-tab-${target.id}`);
      btn?.focus();
      btn?.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  }

  return (
    <div
      role="tablist"
      aria-label={t.nav.sectionsAria}
      className="ml-1.5 flex h-full items-stretch overflow-x-auto"
      onKeyDown={onKeyDown}
    >
      {sections.map((s) => {
        const active = s.id === current.id;
        return (
          <button
            key={s.id}
            id={`secao-tab-${s.id}`}
            role="tab"
            type="button"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onSelect(s)}
            className={`flex-none cursor-pointer border-0 border-b-2 px-[13px] text-[12px] whitespace-nowrap ${
              active
                ? "border-accent text-ink"
                : "border-transparent text-ink-muted hover:text-ink"
            }`}
          >
            {s.label}
          </button>
        );
      })}
    </div>
  );
}

/** Sub-abas da subbar de 32px (underline 2px `--ink-faint`) ou rótulo contextual. */
export function SubBar({
  subs,
  value,
  ctx,
  onSelect,
}: {
  subs: SubTab[];
  value: PageId;
  ctx?: string;
  onSelect: (id: PageId) => void;
}) {
  const { t } = useI18n();

  if (subs.length === 0) {
    return (
      <span className="self-center truncate px-0.5 text-[11px] text-ink-muted">
        {ctx ?? ""}
      </span>
    );
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    const idx = subs.findIndex((s) => s.id === value);
    if (idx < 0) return;
    let next = idx;
    if (e.key === "ArrowRight") next = (idx + 1) % subs.length;
    else if (e.key === "ArrowLeft") next = (idx - 1 + subs.length) % subs.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = subs.length - 1;
    else return;
    e.preventDefault();
    const target = subs[next];
    if (target) {
      onSelect(target.id);
      const btn = document.getElementById(`sub-tab-${target.id}`);
      btn?.focus();
      btn?.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  }

  return (
    <div
      role="tablist"
      aria-label={t.nav.subSectionsAria}
      className="flex min-w-0 items-stretch overflow-x-auto"
      onKeyDown={onKeyDown}
    >
      {subs.map((s) => {
        const active = s.id === value;
        return (
          <button
            key={s.id}
            id={`sub-tab-${s.id}`}
            role="tab"
            type="button"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onSelect(s.id)}
            className={`flex-none cursor-pointer border-0 border-b-2 px-3 text-[11px] whitespace-nowrap ${
              active
                ? "border-ink-faint text-ink"
                : "border-transparent text-ink-muted hover:text-ink"
            }`}
          >
            {s.label}
          </button>
        );
      })}
    </div>
  );
}
