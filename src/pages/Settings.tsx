import { useEffect, useMemo, useState } from "react";
import {
  type AppConfig,
  formatError,
  getConfig,
  isAppError,
  saveConfig,
  scpStatus,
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

export function SettingsPage({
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
  const [boundPort, setBoundPort] = useState<number | null>(null);

  const refreshBoundPort = () => {
    scpStatus()
      .then((status) => setBoundPort(status.bind_port))
      .catch(() => setBoundPort(null));
  };

  useEffect(() => {
    getConfig()
      .then((cfg) => {
        setLoaded(cfg);
        setDraft(cfg);
      })
      .catch((err) => setLoadError(formatError(err)));
    refreshBoundPort();
  }, []);

  const dirty = useMemo(() => {
    if (!loaded || !draft) return false;
    return (
      loaded.local_ae_title !== draft.local_ae_title ||
      loaded.listen_port !== draft.listen_port ||
      loaded.strict_called_ae !== draft.strict_called_ae ||
      loaded.store_dir !== draft.store_dir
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
      refreshBoundPort();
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

  if (loadError) {
    return (
      <Section title={t.settings.title}>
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
      <Section title={t.settings.title}>
        <p className="px-[14px] py-4 text-[11.5px] text-ink-faint">
          {t.common.loading}
        </p>
      </Section>
    );
  }

  return (
    <div>
      <Section
        title={t.settings.title}
        right={
          boundPort !== null ? (
            <StatusText tone="ok" label={`SCP :${boundPort}`} />
          ) : undefined
        }
      >
        <div className="max-w-2xl space-y-4 px-[14px] pb-4">
          <SourceNote>{t.settings.subtitle}</SourceNote>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field
              label={t.settings.aeLabel}
              hint={t.settings.aeHint}
              error={fieldErrors.local_ae_title}
            >
              <input
                type="text"
                className={`${V5_INPUT_CLASS} mono`}
                value={draft.local_ae_title}
                maxLength={16}
                spellCheck={false}
                onChange={(e) =>
                  setDraft({ ...draft, local_ae_title: e.target.value })
                }
              />
            </Field>

            <Field
              label={t.settings.portLabel}
              hint={t.settings.portHint}
              error={fieldErrors.listen_port}
            >
              <input
                type="number"
                className={`${V5_INPUT_CLASS} num`}
                value={draft.listen_port}
                min={1024}
                max={65535}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    listen_port: Number.parseInt(e.target.value, 10) || 0,
                  })
                }
              />
            </Field>
          </div>

          {boundPort !== null && loaded && boundPort !== loaded.listen_port && (
            <p
              className="rounded-[3px] border border-warn/40 px-2.5 py-1.5 text-[11px] text-warn"
              style={{ background: "var(--zone-warn)" }}
            >
              {t.settings.portFallback(boundPort, loaded.listen_port)}
            </p>
          )}

          <div className="rounded-[3px] border border-line bg-surface p-2.5">
            <label className="flex cursor-pointer items-center gap-2 text-[12px] text-ink">
              <input
                type="checkbox"
                checked={draft.strict_called_ae}
                onChange={(e) =>
                  setDraft({ ...draft, strict_called_ae: e.target.checked })
                }
              />
              {t.settings.strictLabel}
            </label>
            <SourceNote>{t.settings.strictHint}</SourceNote>
          </div>

          <Field
            label={t.settings.storeLabel}
            hint={t.settings.storeHint}
            error={fieldErrors.store_dir}
          >
            <input
              type="text"
              className={`${V5_INPUT_CLASS} mono`}
              value={draft.store_dir}
              spellCheck={false}
              onChange={(e) => setDraft({ ...draft, store_dir: e.target.value })}
            />
          </Field>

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

          <div
            className="rounded-[3px] border border-warn/40 px-3 py-2 text-[11px] text-warn"
            style={{ background: "var(--zone-warn)" }}
          >
            {t.settings.securityWarning}
          </div>
        </div>
      </Section>
    </div>
  );
}
