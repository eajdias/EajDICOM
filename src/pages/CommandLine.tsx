import { useEffect, useState } from "react";
import {
  type CliInstallStatus,
  cliInstall,
  cliInstallStatus,
  cliUninstall,
  formatError,
} from "../lib/api";
import { V5_BTN_PRIMARY, V5_BTN_SECONDARY } from "../components/Field";
import { Section } from "../components/ds/Section";
import { SourceNote } from "../components/ds/SourceNote";
import { StatusText, type StatusTone } from "../components/ds/StatusText";
import { useI18n } from "../lib/i18n";

type Busy = "loading" | "idle" | "installing" | "uninstalling";

export function CommandLinePage() {
  const { t } = useI18n();
  const [status, setStatus] = useState<CliInstallStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<Busy>("loading");
  const [lastMessage, setLastMessage] = useState<string | null>(null);

  const refresh = async () => {
    setBusy("loading");
    setError(null);
    try {
      setStatus(await cliInstallStatus());
    } catch (e) {
      setError(formatError(e));
    } finally {
      setBusy("idle");
    }
  };

  useEffect(() => {
    void refresh();
  }, []);

  const install = async () => {
    setBusy("installing");
    setError(null);
    setLastMessage(null);
    try {
      const path = await cliInstall();
      setLastMessage(t.cli.installedAt(path));
      await refresh();
    } catch (e) {
      setError(formatError(e));
      setBusy("idle");
    }
  };

  const uninstall = async () => {
    setBusy("uninstalling");
    setError(null);
    setLastMessage(null);
    try {
      setLastMessage(await cliUninstall());
      await refresh();
    } catch (e) {
      setError(formatError(e));
      setBusy("idle");
    }
  };

  const stateBadge = (): { tone: StatusTone; label: string } => {
    if (busy === "loading" || !status) {
      return { tone: "none", label: t.cli.checking };
    }
    if (status.status === "installed") {
      return { tone: "ok", label: t.cli.states.installed };
    }
    if (status.status === "stale") {
      return { tone: "warn", label: t.cli.states.stale };
    }
    if (status.status === "unsupported") {
      return { tone: "none", label: t.cli.states.unsupported };
    }
    return { tone: "none", label: t.cli.states.notInstalled };
  };

  const badge = stateBadge();
  const installLabel =
    status?.status === "installed"
      ? t.cli.buttons.reinstall
      : status?.status === "stale"
        ? t.cli.buttons.replace
        : t.cli.buttons.install;

  return (
    <div>
      <Section
        title={t.cli.title}
        right={<StatusText tone={badge.tone} label={badge.label} />}
      >
        <div className="max-w-3xl space-y-3 px-[14px] pb-4">
          <SourceNote>{t.cli.subtitle}</SourceNote>

          {error && (
            <div
              className="rounded-[3px] border border-bad/40 px-2.5 py-1.5 text-[11.5px] text-bad"
              style={{ background: "var(--zone-bad)" }}
            >
              {error}
            </div>
          )}

          {status && (
            <div className="rounded-[3px] border border-line bg-surface p-3">
              <dl className="m-0 grid grid-cols-1 gap-x-4 gap-y-1.5 text-[11.5px] sm:grid-cols-[110px_1fr]">
                <dt className="text-ink-faint">{t.cli.labels.binary}</dt>
                <dd className="mono m-0 break-all text-ink-soft">
                  {status.binary_path}
                </dd>
                {status.install_path && (
                  <>
                    <dt className="text-ink-faint">{t.cli.labels.installPath}</dt>
                    <dd className="mono m-0 break-all text-accent">
                      {status.install_path}
                    </dd>
                  </>
                )}
                <dt className="text-ink-faint">{t.cli.labels.platform}</dt>
                <dd className="mono m-0 text-ink-muted">{status.platform}</dd>
              </dl>

              {status.path_hint && (
                <div
                  className="mt-3 rounded-[3px] border border-warn/40 px-2.5 py-1.5 text-[11px] text-warn"
                  style={{ background: "var(--zone-warn)" }}
                >
                  {status.path_hint}
                </div>
              )}

              {lastMessage && (
                <div
                  className="mt-3 rounded-[3px] border border-ok/40 px-2.5 py-1.5 text-[11px] text-ok"
                  style={{ background: "var(--zone-ok)" }}
                >
                  {lastMessage}
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {!status || status.status === "unsupported" ? (
              <span className="text-[11px] text-ink-faint">
                {t.cli.unsupportedNote}
              </span>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => void install()}
                  disabled={busy !== "idle"}
                  className={V5_BTN_PRIMARY}
                >
                  {busy === "installing" ? t.cli.buttons.installing : installLabel}
                </button>
                {(status.status === "installed" || status.status === "stale") && (
                  <button
                    type="button"
                    onClick={() => void uninstall()}
                    disabled={busy !== "idle"}
                    className={V5_BTN_SECONDARY}
                  >
                    {busy === "uninstalling"
                      ? t.cli.buttons.uninstalling
                      : t.cli.buttons.uninstall}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void refresh()}
                  disabled={busy !== "idle"}
                  className={V5_BTN_SECONDARY}
                >
                  {t.common.refresh}
                </button>
              </>
            )}
          </div>
        </div>
      </Section>

      <Section title={t.cli.usageTitle}>
        <div className="max-w-3xl space-y-2 px-[14px] pb-4">
          <SourceNote>{t.cli.usageSubtitle}</SourceNote>
          <pre className="m-0 overflow-x-auto rounded-[3px] border border-line bg-surface p-3 text-[11.5px] text-ink-soft">
            {`eajdicom-cli config show
eajdicom-cli scu echo <peer-id>
eajdicom-cli --json studies list
eajdicom-cli activity list --direction outbound --command C-STORE-RQ
eajdicom-cli inspect file ~/exames/IM0001.dcm`}
          </pre>
        </div>
      </Section>
    </div>
  );
}
