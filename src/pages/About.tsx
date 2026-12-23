import { useEffect, useState } from "react";
import { getVersion } from "@tauri-apps/api/app";
import { Section } from "../components/ds/Section";
import { SourceNote } from "../components/ds/SourceNote";
import { useI18n } from "../lib/i18n";

/** Diretrizes & Sobre — modelado na tabela `Configurações` da v5 do zscan-omnichannel. */
export function AboutPage() {
  const { t } = useI18n();
  const [version, setVersion] = useState<string>("1.0.0");

  useEffect(() => {
    getVersion()
      .then(setVersion)
      .catch(() => {});
  }, []);

  const rows = t.about.rows(version);

  return (
    <div>
      <Section title={t.about.title}>
        <div className="max-w-[1240px] px-[14px] pb-4">
          <SourceNote>{t.about.subtitle}</SourceNote>

          <table className="v5-table mt-2">
            <thead>
              <tr>
                <th className="w-52">{t.about.tableCols.item}</th>
                <th>{t.about.tableCols.state}</th>
                <th>{t.about.tableCols.where}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([item, state, where]) => (
                <tr key={item}>
                  <td className="whitespace-nowrap text-ink">{item}</td>
                  <td className="text-ink-soft">{state}</td>
                  <td className="text-ink-muted">{where}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title={t.about.scopeTitle}>
        <div className="max-w-4xl px-[14px] pb-4">
          <ul className="m-0 list-disc space-y-1.5 pl-4 text-[12px] text-ink-soft">
            {t.about.scopeBullets.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        </div>
      </Section>
    </div>
  );
}
