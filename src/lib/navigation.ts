import type { Translations } from "./i18n";

export type PageId =
  | "overview"
  | "scu"
  | "peers"
  | "store"
  | "inspect"
  | "worklist"
  | "activity"
  | "settings"
  | "mcp"
  | "cli"
  | "about";

export type SectionId =
  | "painel"
  | "rede"
  | "arquivo"
  | "worklist"
  | "atividade"
  | "sistema";

export interface SubTab {
  id: PageId;
  label: string;
}

export interface NavSection {
  id: SectionId;
  label: string;
  defaultPage: PageId;
  subs: SubTab[];
  ctx?: string;
}

export function buildSections(t: Translations): NavSection[] {
  return [
    {
      id: "painel",
      label: t.nav.sections.painel,
      defaultPage: "overview",
      subs: [],
      ctx: t.nav.ctx.painel,
    },
    {
      id: "rede",
      label: t.nav.sections.rede,
      defaultPage: "scu",
      subs: [
        { id: "scu", label: t.nav.subs.scu },
        { id: "peers", label: t.nav.subs.peers },
      ],
    },
    {
      id: "arquivo",
      label: t.nav.sections.arquivo,
      defaultPage: "store",
      subs: [
        { id: "store", label: t.nav.subs.store },
        { id: "inspect", label: t.nav.subs.inspect },
      ],
    },
    {
      id: "worklist",
      label: t.nav.sections.worklist,
      defaultPage: "worklist",
      subs: [],
      ctx: t.nav.ctx.worklist,
    },
    {
      id: "atividade",
      label: t.nav.sections.atividade,
      defaultPage: "activity",
      subs: [],
      ctx: t.nav.ctx.atividade,
    },
    {
      id: "sistema",
      label: t.nav.sections.sistema,
      defaultPage: "settings",
      subs: [
        { id: "settings", label: t.nav.subs.settings },
        { id: "mcp", label: t.nav.subs.mcp },
        { id: "cli", label: t.nav.subs.cli },
        { id: "about", label: t.nav.subs.about },
      ],
    },
  ];
}

export function sectionForPage(sections: NavSection[], page: PageId): NavSection {
  return (
    sections.find(
      (s) => s.defaultPage === page || s.subs.some((sub) => sub.id === page),
    ) ?? sections[0]
  );
}
