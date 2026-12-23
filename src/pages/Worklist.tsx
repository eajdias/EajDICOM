import { useEffect, useState } from "react";
import {
  type NewWorklistEntry,
  type WorklistEntry,
  createWorklistEntry,
  deleteWorklistEntry,
  formatError,
  isAppError,
  listWorklist,
  updateWorklistEntry,
} from "../lib/api";
import {
  Field,
  V5_BTN_PRIMARY,
  V5_BTN_SECONDARY,
  V5_INPUT_CLASS,
} from "../components/Field";
import { Select } from "../components/Select";
import { Section } from "../components/ds/Section";
import { SourceNote } from "../components/ds/SourceNote";
import { useI18n } from "../lib/i18n";

interface DraftEntry {
  id?: string;
  accession_number: string;
  patient_id: string;
  patient_name: string;
  patient_birth_date: string;
  patient_sex: string;
  study_instance_uid: string;
  requested_procedure_id: string;
  requested_procedure_description: string;
  scheduled_station_ae_title: string;
  scheduled_procedure_step_start_date: string;
  scheduled_procedure_step_start_time: string;
  scheduled_procedure_step_id: string;
  scheduled_procedure_step_description: string;
  modality: string;
}

function today(): string {
  const d = new Date();
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(
    d.getDate(),
  ).padStart(2, "0")}`;
}

const EMPTY_DRAFT: DraftEntry = {
  accession_number: "",
  patient_id: "",
  patient_name: "",
  patient_birth_date: "",
  patient_sex: "",
  study_instance_uid: "",
  requested_procedure_id: "",
  requested_procedure_description: "",
  scheduled_station_ae_title: "",
  scheduled_procedure_step_start_date: today(),
  scheduled_procedure_step_start_time: "",
  scheduled_procedure_step_id: "",
  scheduled_procedure_step_description: "",
  modality: "MR",
};

function formatDicomDate(s: string | null): string {
  if (!s || s.length !== 8) return s ?? "—";
  return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`;
}

function formatDicomTime(s: string | null): string {
  if (!s) return "";
  if (s.length === 6) return `${s.slice(0, 2)}:${s.slice(2, 4)}:${s.slice(4, 6)}`;
  if (s.length === 4) return `${s.slice(0, 2)}:${s.slice(2, 4)}`;
  return s;
}

const MODALITIES = ["CT", "MR", "CR", "DX", "US", "PT", "NM", "XA", "MG", "OT", "SC"];

export function WorklistPage() {
  const { t, fmtInt } = useI18n();
  const [entries, setEntries] = useState<WorklistEntry[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [editing, setEditing] = useState<DraftEntry | null>(null);
  const [savingErr, setSavingErr] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<boolean>(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const refresh = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      setEntries(await listWorklist());
    } catch (err) {
      setLoadError(formatError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refresh();
  }, []);

  const openAdd = () => {
    setEditing({ ...EMPTY_DRAFT, scheduled_procedure_step_start_date: today() });
    setFieldErrors({});
    setSavingErr(null);
  };

  const openEdit = (entry: WorklistEntry) => {
    setEditing({
      id: entry.id,
      accession_number: entry.accession_number,
      patient_id: entry.patient_id,
      patient_name: entry.patient_name,
      patient_birth_date: entry.patient_birth_date ?? "",
      patient_sex: entry.patient_sex ?? "",
      study_instance_uid: entry.study_instance_uid,
      requested_procedure_id: entry.requested_procedure_id ?? "",
      requested_procedure_description: entry.requested_procedure_description ?? "",
      scheduled_station_ae_title: entry.scheduled_station_ae_title,
      scheduled_procedure_step_start_date: entry.scheduled_procedure_step_start_date,
      scheduled_procedure_step_start_time: entry.scheduled_procedure_step_start_time ?? "",
      scheduled_procedure_step_id: entry.scheduled_procedure_step_id,
      scheduled_procedure_step_description: entry.scheduled_procedure_step_description ?? "",
      modality: entry.modality,
    });
    setFieldErrors({});
    setSavingErr(null);
  };

  const cancelEdit = () => {
    setEditing(null);
    setFieldErrors({});
    setSavingErr(null);
  };

  useEffect(() => {
    if (editing === null) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") cancelEdit();
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [editing]);

  const handleSave = async () => {
    if (!editing) return;
    setSaving(true);
    setFieldErrors({});
    setSavingErr(null);
    const optional = (v: string) => (v.trim() ? v.trim() : undefined);
    try {
      if (editing.id) {
        await updateWorklistEntry({
          id: editing.id,
          accession_number: editing.accession_number,
          patient_id: editing.patient_id,
          patient_name: editing.patient_name,
          patient_birth_date: editing.patient_birth_date.trim() || null,
          patient_sex: editing.patient_sex.trim() || null,
          study_instance_uid: editing.study_instance_uid,
          requested_procedure_id: editing.requested_procedure_id.trim() || null,
          requested_procedure_description:
            editing.requested_procedure_description.trim() || null,
          scheduled_station_ae_title: editing.scheduled_station_ae_title,
          scheduled_procedure_step_start_date: editing.scheduled_procedure_step_start_date,
          scheduled_procedure_step_start_time:
            editing.scheduled_procedure_step_start_time.trim() || null,
          scheduled_procedure_step_id: editing.scheduled_procedure_step_id,
          scheduled_procedure_step_description:
            editing.scheduled_procedure_step_description.trim() || null,
          modality: editing.modality,
        });
      } else {
        const created: NewWorklistEntry = {
          accession_number: editing.accession_number,
          patient_id: editing.patient_id,
          patient_name: editing.patient_name,
          patient_birth_date: optional(editing.patient_birth_date),
          patient_sex: optional(editing.patient_sex),
          study_instance_uid: optional(editing.study_instance_uid),
          requested_procedure_id: optional(editing.requested_procedure_id),
          requested_procedure_description: optional(
            editing.requested_procedure_description,
          ),
          scheduled_station_ae_title: editing.scheduled_station_ae_title,
          scheduled_procedure_step_start_date: editing.scheduled_procedure_step_start_date,
          scheduled_procedure_step_start_time: optional(
            editing.scheduled_procedure_step_start_time,
          ),
          scheduled_procedure_step_id: optional(editing.scheduled_procedure_step_id),
          scheduled_procedure_step_description: optional(
            editing.scheduled_procedure_step_description,
          ),
          modality: editing.modality,
        };
        await createWorklistEntry(created);
      }
      await refresh();
      cancelEdit();
    } catch (err: unknown) {
      if (isAppError(err) && err.kind === "Validation") {
        setFieldErrors({ [err.message.field]: err.message.reason });
      } else {
        setSavingErr(formatError(err));
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (entry: WorklistEntry) => {
    if (confirmDeleteId !== entry.id) {
      setConfirmDeleteId(entry.id);
      window.setTimeout(() => {
        setConfirmDeleteId((cur) => (cur === entry.id ? null : cur));
      }, 4000);
      return;
    }
    setConfirmDeleteId(null);
    try {
      await deleteWorklistEntry(entry.id);
      await refresh();
    } catch (err) {
      setLoadError(formatError(err));
    }
  };

  return (
    <div>
      {editing !== null ? (
        <Section
          title={editing.id ? t.worklist.formEdit : t.worklist.formAdd}
          right={
            <button type="button" onClick={cancelEdit} className={V5_BTN_SECONDARY}>
              {t.common.closeEsc}
            </button>
          }
        >
          <div className="max-w-4xl space-y-3 px-[14px] pb-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <Field
                  label={t.worklist.fields.accession}
                  error={fieldErrors.accession_number}
                >
                  <input
                    autoFocus
                    className={`${V5_INPUT_CLASS} mono`}
                    value={editing.accession_number}
                    spellCheck={false}
                    onChange={(e) =>
                      setEditing({ ...editing, accession_number: e.target.value })
                    }
                  />
                </Field>
              </div>
              <Field label={t.worklist.fields.modality} error={fieldErrors.modality}>
                <Select
                  value={editing.modality}
                  onChange={(e) =>
                    setEditing({ ...editing, modality: e.target.value })
                  }
                  className="w-full"
                >
                  {MODALITIES.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label={t.worklist.fields.patientId} error={fieldErrors.patient_id}>
                <input
                  className={`${V5_INPUT_CLASS} mono`}
                  value={editing.patient_id}
                  spellCheck={false}
                  onChange={(e) =>
                    setEditing({ ...editing, patient_id: e.target.value })
                  }
                />
              </Field>
              <Field
                label={t.worklist.fields.patientName}
                hint={t.worklist.fields.patientNameHint}
                error={fieldErrors.patient_name}
              >
                <input
                  className={V5_INPUT_CLASS}
                  value={editing.patient_name}
                  spellCheck={false}
                  onChange={(e) =>
                    setEditing({ ...editing, patient_name: e.target.value })
                  }
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <Field
                label={t.worklist.fields.birthDate}
                hint={t.worklist.fields.birthDateHint}
              >
                <input
                  className={`${V5_INPUT_CLASS} mono`}
                  value={editing.patient_birth_date}
                  spellCheck={false}
                  placeholder="19800101"
                  onChange={(e) =>
                    setEditing({ ...editing, patient_birth_date: e.target.value })
                  }
                />
              </Field>
              <Field label={t.worklist.fields.sex}>
                <Select
                  value={editing.patient_sex}
                  onChange={(e) =>
                    setEditing({ ...editing, patient_sex: e.target.value })
                  }
                  className="w-full"
                >
                  <option value="">—</option>
                  <option value="M">M</option>
                  <option value="F">F</option>
                  <option value="O">O</option>
                </Select>
              </Field>
              <Field
                label={t.worklist.fields.schedDate}
                hint={t.worklist.fields.schedDateHint}
                error={fieldErrors.scheduled_procedure_step_start_date}
              >
                <input
                  className={`${V5_INPUT_CLASS} mono`}
                  value={editing.scheduled_procedure_step_start_date}
                  spellCheck={false}
                  placeholder={today()}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      scheduled_procedure_step_start_date: e.target.value,
                    })
                  }
                />
              </Field>
              <Field
                label={t.worklist.fields.schedTime}
                hint={t.worklist.fields.schedTimeHint}
              >
                <input
                  className={`${V5_INPUT_CLASS} mono`}
                  value={editing.scheduled_procedure_step_start_time}
                  spellCheck={false}
                  placeholder="093000"
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      scheduled_procedure_step_start_time: e.target.value,
                    })
                  }
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Field
                label={t.worklist.fields.stationAe}
                hint={t.worklist.fields.stationAeHint}
                error={fieldErrors.scheduled_station_ae_title}
              >
                <input
                  className={`${V5_INPUT_CLASS} mono`}
                  value={editing.scheduled_station_ae_title}
                  maxLength={16}
                  spellCheck={false}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      scheduled_station_ae_title: e.target.value,
                    })
                  }
                />
              </Field>
              <Field label={t.worklist.fields.reqProcDesc}>
                <input
                  className={V5_INPUT_CLASS}
                  value={editing.requested_procedure_description}
                  spellCheck={false}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      requested_procedure_description: e.target.value,
                    })
                  }
                />
              </Field>
              <Field label={t.worklist.fields.stepDesc}>
                <input
                  className={V5_INPUT_CLASS}
                  value={editing.scheduled_procedure_step_description}
                  spellCheck={false}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      scheduled_procedure_step_description: e.target.value,
                    })
                  }
                />
              </Field>
            </div>

            <details className="rounded-[3px] border border-line bg-surface p-2.5 text-[11px]">
              <summary className="cursor-pointer text-ink-muted">
                {t.worklist.fields.advanced}
              </summary>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <Field label={t.worklist.fields.studyUid}>
                  <input
                    className={`${V5_INPUT_CLASS} mono text-[11px]`}
                    value={editing.study_instance_uid}
                    spellCheck={false}
                    placeholder="2.25.…"
                    onChange={(e) =>
                      setEditing({ ...editing, study_instance_uid: e.target.value })
                    }
                  />
                </Field>
                <Field label={t.worklist.fields.spsId}>
                  <input
                    className={`${V5_INPUT_CLASS} mono`}
                    value={editing.scheduled_procedure_step_id}
                    spellCheck={false}
                    placeholder="SPS-…"
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        scheduled_procedure_step_id: e.target.value,
                      })
                    }
                  />
                </Field>
                <Field label={t.worklist.fields.reqProcId}>
                  <input
                    className={`${V5_INPUT_CLASS} mono`}
                    value={editing.requested_procedure_id}
                    spellCheck={false}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        requested_procedure_id: e.target.value,
                      })
                    }
                  />
                </Field>
              </div>
            </details>

            {savingErr && (
              <p
                className="rounded-[3px] border border-bad/40 px-2.5 py-1.5 text-[11.5px] text-bad"
                style={{ background: "var(--zone-bad)" }}
              >
                {savingErr}
              </p>
            )}

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => void handleSave()}
                disabled={saving}
                className={V5_BTN_PRIMARY}
              >
                {saving ? t.common.saving : t.common.save}
              </button>
              <button
                type="button"
                onClick={cancelEdit}
                className={V5_BTN_SECONDARY}
              >
                {t.common.cancel}
              </button>
            </div>
          </div>
        </Section>
      ) : (
        <Section
          title={t.worklist.title}
          right={
            <>
              <span className="num">{fmtInt(entries.length)}</span>
              <button type="button" onClick={openAdd} className={V5_BTN_PRIMARY}>
                {t.worklist.addBtn}
              </button>
            </>
          }
        >
          <div className="px-[14px] pb-2">
            <SourceNote>{t.worklist.subtitle}</SourceNote>
            {loadError && (
              <p
                className="mt-2 rounded-[3px] border border-bad/40 px-2.5 py-1.5 text-[11.5px] text-bad"
                style={{ background: "var(--zone-bad)" }}
              >
                {loadError}
              </p>
            )}
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-label={t.worklist.title}
            className="overflow-x-auto"
          >
            <table className="v5-table">
              <thead>
                <tr>
                  <th className="w-36">{t.worklist.cols.scheduled}</th>
                  <th>{t.worklist.cols.patient}</th>
                  <th>{t.worklist.cols.accession}</th>
                  <th>{t.worklist.cols.procedure}</th>
                  <th className="w-16">{t.worklist.cols.modality}</th>
                  <th>{t.worklist.cols.station}</th>
                  <th className="text-right w-40">{t.worklist.cols.actions}</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7} className="py-6 text-center text-ink-faint">
                      {t.common.loading}
                    </td>
                  </tr>
                ) : entries.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-ink-faint">
                      {t.worklist.empty}
                    </td>
                  </tr>
                ) : (
                  entries.map((entry) => (
                    <tr key={entry.id}>
                      <td className="mono text-[11px] text-ink-soft">
                        {formatDicomDate(entry.scheduled_procedure_step_start_date)}
                        {entry.scheduled_procedure_step_start_time && (
                          <span className="ml-1.5 text-ink-faint">
                            {formatDicomTime(
                              entry.scheduled_procedure_step_start_time,
                            )}
                          </span>
                        )}
                      </td>
                      <td>
                        <span className="text-ink">{entry.patient_name}</span>
                        <span className="mono ml-2 text-[10.5px] text-ink-faint">
                          {entry.patient_id}
                        </span>
                      </td>
                      <td className="mono text-[11px] text-ink-soft">
                        {entry.accession_number}
                      </td>
                      <td className="text-ink-muted">
                        {entry.requested_procedure_description ||
                          entry.scheduled_procedure_step_description ||
                          "—"}
                      </td>
                      <td className="mono text-[11px] text-accent">
                        {entry.modality}
                      </td>
                      <td className="mono text-[11px] text-ok">
                        {entry.scheduled_station_ae_title}
                      </td>
                      <td className="text-right">
                        <span className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(entry)}
                            className="cursor-pointer rounded-[3px] border border-line bg-transparent px-2 py-[1px] text-[10.5px] text-ink-muted hover:bg-hover hover:text-ink"
                          >
                            {t.common.edit}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(entry)}
                            className={`cursor-pointer rounded-[3px] border px-2 py-[1px] text-[10.5px] ${
                              confirmDeleteId === entry.id
                                ? "border-bad bg-bad font-semibold text-canvas"
                                : "border-line bg-transparent text-ink-muted hover:border-bad/60 hover:text-bad"
                            }`}
                          >
                            {confirmDeleteId === entry.id
                              ? t.common.confirmDelete
                              : t.common.delete}
                          </button>
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Section>
      )}
    </div>
  );
}
