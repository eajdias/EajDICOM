import { useEffect, useMemo, useState } from "react";
import {
  type AppConfig,
  type McpStatus,
  formatError,
  getConfig,
  isAppError,
  mcpStatus,
  saveConfig,
} from "../lib/api";
import {
  Field,
  V5_BTN_PRIMARY,
  V5_BTN_SECONDARY,
  V5_INPUT_CLASS,
} from "../components/Field";
import { Section } from "../components/ds/Section";
import { SourceNote } from "../components/ds/SourceNote";
import { StatusText } from "../components/ds/StatusText";
import { useI18n } from "../lib/i18n";

function buildMcpConfigSnippet(port: number): string {
  return JSON.stringify(
    {
      mcpServers: {
        eajdicom: {
          type: "http",
          url: `http://127.0.0.1:${port}/mcp`,
        },
      },
    },
    null,
    2,
  );
}

function buildMcpCliCommand(port: number): string {
  return `claude mcp add --transport http eajdicom http://127.0.0.1:${port}/mcp`;
}

export function McpPage({
  onConfigSaved,
}: {
  onConfigSaved?: () => void;
}) {
  const { t } = useI18n();
  const [loaded, setLoaded] = useState<AppConfig | null>(null);
  const [draft, setDraft] = useState<AppConfig | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [mcpCopiedAt, setMcpCopiedAt] = useState<number | null>(null);
  const [mcpCopyError, setMcpCopyError] = useState<string | null>(null);
  const [mcpCliCopiedAt, setMcpCliCopiedAt] = useState<number | null>(null);
  const [mcpCliCopyError, setMcpCliCopyError] = useState<string | null>(null);
  const [runtimeStatus, setRuntimeStatus] = useState<McpStatus | null>(null);

  useEffect(() => {
    getConfig()
      .then((cfg) => {
        setLoaded(cfg);
        setDraft(cfg);
      })
      .catch((err) => setLoadError(formatError(err)));
    mcpStatus()
      .then(setRuntimeStatus)
      .catch(() => {});
  }, []);

  const dirty = useMemo(() => {
    if (!loaded || !draft) return false;
    return (
      loaded.mcp.enabled !== draft.mcp.enabled ||
      loaded.mcp.port !== draft.mcp.port
    );
  }, [loaded, draft]);

  const handleSave = async () => {
    if (!draft) return;
    setSaving(true);
    setSaveError(null);
    setFieldErrors({});
    try {
      const saved = await saveConfig(draft);
      setLoaded(saved);
      setDraft(saved);
      setSavedAt(Date.now());
      try {
        setRuntimeStatus(await mcpStatus());
      } catch {
        // Ignore status refresh failure.
      }
      onConfigSaved?.();
    } catch (err: unknown) {
      if (isAppError(err) && err.kind === "Validation") {
        setFieldErrors({ [err.message.field]: err.message.reason });
      } else {
        setSaveError(formatError(err));
      }
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    if (!loaded) return;
    setDraft(loaded);
    setFieldErrors({});
    setSaveError(null);
  };

  const servedPort =
    runtimeStatus?.state === "running"
      ? runtimeStatus.bind_port
      : loaded?.mcp.port;
  const mcpConfigSnippet = useMemo(
    () => (servedPort === undefined ? "" : buildMcpConfigSnippet(servedPort)),
    [servedPort],
  );
  const mcpCliCommand = useMemo(
    () => (servedPort === undefined ? "" : buildMcpCliCommand(servedPort)),
    [servedPort],
  );

  const copyToClipboard = async (
    body: string,
    onSuccess: (ts: number) => void,
    onError: (msg: string | null) => void,
  ) => {
    if (!body) return;
    onError(null);
    try {
      await navigator.clipboard.writeText(body);
      onSuccess(Date.now());
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : "clipboard error");
    }
  };

  if (loadError) {
    return (
      <Section title={t.mcp.title}>
        <div className="px-[14px] pb-3">
          <p
            className="rounded-[3px] border border-bad/40 px-2.5 py-1.5 text-[11.5px] text-bad"
            style={{ background: "var(--zone-bad)" }}
          >
            {loadError}
          </p>
        </div>
      </Section>
    );
  }

  if (!draft) {
    return (
      <Section title={t.mcp.title}>
        <p className="px-[14px] py-4 text-[11.5px] text-ink-faint">
          {t.common.loading}
        </p>
      </Section>
    );
  }

  const badge =
    runtimeStatus?.state === "running"
      ? { tone: "ok" as const, label: t.mcp.statusRunning(runtimeStatus.bind_addr) }
      : runtimeStatus?.state === "failed"
        ? { tone: "bad" as const, label: t.mcp.statusFailed }
        : { tone: "none" as const, label: t.mcp.statusDisabled };

  return (
    <div>
      <Section
        title={t.mcp.title}
        right={runtimeStatus ? <StatusText tone={badge.tone} label={badge.label} /> : undefined}
      >
        <div className="max-w-2xl space-y-4 px-[14px] pb-4">
          <SourceNote>{t.mcp.subtitle}</SourceNote>

          {runtimeStatus?.state === "running" &&
            loaded &&
            runtimeStatus.bind_port !== loaded.mcp.port && (
              <p
                className="rounded-[3px] border border-warn/40 px-2.5 py-1.5 text-[11px] text-warn"
                style={{ background: "var(--zone-warn)" }}
              >
                {t.mcp.portFallback(loaded.mcp.port, runtimeStatus.bind_port)}
              </p>
            )}

          {runtimeStatus?.state === "failed" && (
            <p
              className="rounded-[3px] border border-bad/40 px-2.5 py-1.5 text-[11px] text-bad"
              style={{ background: "var(--zone-bad)" }}
            >
              {t.mcp.startFailed(runtimeStatus.reason)}
            </p>
          )}

          <div className="rounded-[3px] border border-line bg-surface p-2.5">
            <label className="flex cursor-pointer items-center gap-2 text-[12px] text-ink">
              <input
                type="checkbox"
                checked={draft.mcp.enabled}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    mcp: { ...draft.mcp, enabled: e.target.checked },
                  })
                }
              />
              {t.mcp.enableLabel}
            </label>
          </div>

          <div className="max-w-xs">
            <Field
              label={t.mcp.portLabel}
              hint={t.mcp.portHint}
              error={fieldErrors["mcp.port"]}
            >
              <input
                type="number"
                className={`${V5_INPUT_CLASS} num`}
                value={draft.mcp.port}
                min={1024}
                max={65535}
                disabled={!draft.mcp.enabled}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    mcp: {
                      ...draft.mcp,
                      port: Number.parseInt(e.target.value, 10) || 0,
                    },
                  })
                }
              />
            </Field>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={!dirty || saving}
              className={V5_BTN_PRIMARY}
            >
              {saving ? t.common.saving : t.common.save}
            </button>
            <button
              type="button"
              onClick={handleReset}
              disabled={!dirty || saving}
              className={V5_BTN_SECONDARY}
            >
              {t.common.revert}
            </button>
            {savedAt && !dirty && (
              <StatusText tone="ok" label={t.common.saved} />
            )}
          </div>

          {saveError && (
            <p
              className="rounded-[3px] border border-bad/40 px-2.5 py-1.5 text-[11.5px] text-bad"
              style={{ background: "var(--zone-bad)" }}
            >
              {saveError}
            </p>
          )}
        </div>
      </Section>

      {loaded && (
        <div className="grid grid-cols-1 lg:grid-cols-2">
          <Section
            className="border-b lg:border-b-0"
            title={t.mcp.snippetTitle}
            right={
              <button
                type="button"
                onClick={() =>
                  void copyToClipboard(
                    mcpConfigSnippet,
                    (ts) => {
                      setMcpCopiedAt(ts);
                      window.setTimeout(() => setMcpCopiedAt(null), 2000);
                    },
                    setMcpCopyError,
                  )
                }
                className={V5_BTN_SECONDARY}
              >
                {mcpCopiedAt ? t.common.copied : t.common.copy}
              </button>
            }
          >
            <div className="space-y-2 px-[14px] pb-3">
              <pre className="m-0 overflow-x-auto rounded-[3px] border border-line bg-surface p-2.5 text-[11px] text-ink-soft">
                {mcpConfigSnippet}
              </pre>
              <SourceNote>
                {t.mcp.snippetNote}{" "}
                {!loaded.mcp.enabled && (
                  <span className="text-warn">{t.mcp.disabledWarn}</span>
                )}
              </SourceNote>
              {mcpCopyError && (
                <p className="text-[11px] text-bad">{t.mcp.copyErr(mcpCopyError)}</p>
              )}
            </div>
          </Section>

          <Section
            className="border-b-0 lg:border-l lg:border-line"
            title={t.mcp.cliTitle}
            right={
              <button
                type="button"
                onClick={() =>
                  void copyToClipboard(
                    mcpCliCommand,
                    (ts) => {
                      setMcpCliCopiedAt(ts);
                      window.setTimeout(() => setMcpCliCopiedAt(null), 2000);
                    },
                    setMcpCliCopyError,
                  )
                }
                className={V5_BTN_SECONDARY}
              >
                {mcpCliCopiedAt ? t.common.copied : t.common.copy}
              </button>
            }
          >
            <div className="space-y-2 px-[14px] pb-3">
              <pre className="m-0 overflow-x-auto rounded-[3px] border border-line bg-surface p-2.5 text-[11px] text-ink-soft">
                {mcpCliCommand}
              </pre>
              <SourceNote>{t.mcp.cliNote}</SourceNote>
              {mcpCliCopyError && (
                <p className="text-[11px] text-bad">
                  {t.mcp.copyErr(mcpCliCopyError)}
                </p>
              )}
            </div>
          </Section>
        </div>
      )}
    </div>
  );
}
