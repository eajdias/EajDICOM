import { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import {
  type Peer,
  type QrLevel,
  type QrRoot,
  type ScuEchoResult,
  type ScuFindMatch,
  type ScuFindResult,
  type ScuGetResult,
  type ScuMoveResult,
  type ScuQueryKeys,
  type ScuStoreOutcome,
  type StudyRow,
  formatError,
  listInstanceFilesForStudies,
  listPeers,
  listStudies,
  scuEcho,
  scuFind,
  scuGet,
  scuMove,
  scuStore,
} from "../lib/api";
import {
  Field,
  V5_BTN_PRIMARY,
  V5_BTN_SECONDARY,
  V5_INPUT_CLASS,
} from "../components/Field";
import { Select } from "../components/Select";
import { Section } from "../components/ds/Section";
import { SegToggle } from "../components/ds/SegToggle";
import { SourceNote } from "../components/ds/SourceNote";
import { StatusText } from "../components/ds/StatusText";
import { useI18n } from "../lib/i18n";

type Op = "echo" | "find" | "move" | "get" | "store";

const OP_OPTIONS: ReadonlyArray<{ id: Op; label: string }> = [
  { id: "echo", label: "C-ECHO" },
  { id: "find", label: "C-FIND" },
  { id: "move", label: "C-MOVE" },
  { id: "get", label: "C-GET" },
  { id: "store", label: "C-STORE" },
];

interface QueryFormState {
  root: QrRoot;
  level: QrLevel;
  patient_id: string;
  patient_name: string;
  study_instance_uid: string;
  study_date: string;
  modality: string;
  series_instance_uid: string;
  sop_instance_uid: string;
  return_keys: string;
  destination_ae: string;
}

const EMPTY_QUERY: QueryFormState = {
  root: "study",
  level: "STUDY",
  patient_id: "",
  patient_name: "",
  study_instance_uid: "",
  study_date: "",
  modality: "",
  series_instance_uid: "",
  sop_instance_uid: "",
  return_keys:
    "PatientID, PatientName, StudyInstanceUID, StudyDate, StudyDescription, ModalitiesInStudy",
  destination_ae: "",
};

function queryKeysFromForm(form: QueryFormState): ScuQueryKeys {
  const trim = (v: string) => (v.trim() ? v.trim() : undefined);
  const returnKeys = form.return_keys
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return {
    patient_id: trim(form.patient_id),
    patient_name: trim(form.patient_name),
    study_instance_uid: trim(form.study_instance_uid),
    study_date: trim(form.study_date),
    modality: trim(form.modality),
    series_instance_uid: trim(form.series_instance_uid),
    sop_instance_uid: trim(form.sop_instance_uid),
    return_keys: returnKeys.length > 0 ? returnKeys : undefined,
  };
}

function formatDicomDate(d: string | null): string {
  if (!d || d.length !== 8) return d ?? "";
  return `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}`;
}

export function ScuPage() {
  const { t, fmtInt } = useI18n();
  const [peers, setPeers] = useState<Peer[]>([]);
  const [peerId, setPeerId] = useState<string>("");
  const [op, setOp] = useState<Op>("echo");
  const [running, setRunning] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [echoResult, setEchoResult] = useState<ScuEchoResult | null>(null);
  const [findResult, setFindResult] = useState<ScuFindResult | null>(null);
  const [moveResult, setMoveResult] = useState<ScuMoveResult | null>(null);
  const [getResult, setGetResult] = useState<ScuGetResult | null>(null);
  const [storeResult, setStoreResult] = useState<ScuStoreOutcome[] | null>(null);

  const [form, setForm] = useState<QueryFormState>(EMPTY_QUERY);
  const [storeStudies, setStoreStudies] = useState<StudyRow[]>([]);
  const [storeStudiesLoading, setStoreStudiesLoading] = useState<boolean>(false);
  const [selectedStudyUids, setSelectedStudyUids] = useState<Set<string>>(
    () => new Set(),
  );

  const loadStudies = useCallback(async () => {
    setStoreStudiesLoading(true);
    try {
      const rows = await listStudies();
      setStoreStudies(rows);
      setSelectedStudyUids((prev) => {
        const valid = new Set(rows.map((r) => r.study_instance_uid));
        const next = new Set<string>();
        prev.forEach((uid) => {
          if (valid.has(uid)) next.add(uid);
        });
        return next;
      });
    } catch (err) {
      setError(formatError(err));
    } finally {
      setStoreStudiesLoading(false);
    }
  }, []);

  useEffect(() => {
    if (op === "store") {
      void loadStudies();
    }
  }, [op, loadStudies]);

  useEffect(() => {
    listPeers()
      .then((rows) => {
        setPeers(rows);
        if (rows.length > 0 && !peerId) setPeerId(rows[0].id);
      })
      .catch((err) => setError(formatError(err)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const clearResults = () => {
    setEchoResult(null);
    setFindResult(null);
    setMoveResult(null);
    setGetResult(null);
    setStoreResult(null);
    setError(null);
  };

  const handleRun = async () => {
    if (!peerId) {
      setError(t.scu.errNoPeer);
      return;
    }
    setRunning(true);
    clearResults();
    try {
      if (op === "echo") {
        setEchoResult(await scuEcho(peerId));
      } else if (op === "find") {
        setFindResult(
          await scuFind(peerId, form.root, form.level, queryKeysFromForm(form)),
        );
      } else if (op === "move") {
        const dest = form.destination_ae.trim();
        if (!dest) {
          setError(t.scu.errNoDestAe);
          setRunning(false);
          return;
        }
        setMoveResult(
          await scuMove(
            peerId,
            form.root,
            form.level,
            queryKeysFromForm(form),
            dest,
          ),
        );
      } else if (op === "get") {
        setGetResult(
          await scuGet(peerId, form.root, form.level, queryKeysFromForm(form)),
        );
      } else if (op === "store") {
        const studyUids = Array.from(selectedStudyUids);
        if (studyUids.length === 0) {
          setError(t.scu.errNoStudy);
          setRunning(false);
          return;
        }
        const files = await listInstanceFilesForStudies(studyUids);
        if (files.length === 0) {
          setError(t.scu.errEmptyStudies);
          setRunning(false);
          return;
        }
        setStoreResult(await scuStore(peerId, files));
      }
    } catch (err) {
      setError(formatError(err));
    } finally {
      setRunning(false);
    }
  };

  return (
    <div>
      <Section
        title={t.scu.title}
        right={
          <SegToggle
            ariaLabel={t.scu.opLabel}
            options={OP_OPTIONS}
            value={op}
            onChange={(next) => {
              setOp(next);
              clearResults();
            }}
          />
        }
      >
        <div className="max-w-5xl space-y-4 px-[14px] pb-3">
          <SourceNote>{t.scu.subtitle}</SourceNote>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <Field label={t.scu.peerLabel} hint={t.scu.peerHint}>
              <Select
                value={peerId}
                onChange={(e) => setPeerId(e.target.value)}
                className="w-full"
              >
                {peers.length === 0 ? (
                  <option value="">{t.scu.noPeers}</option>
                ) : (
                  peers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.ae_title} @ {p.host}:{p.port})
                    </option>
                  ))
                )}
              </Select>
            </Field>
          </div>

          {op === "echo" ? (
            <div className="rounded-[3px] border border-line bg-surface px-3 py-2 text-[11.5px] text-ink-muted">
              {t.scu.echoNote}
            </div>
          ) : op === "store" ? (
            <StorePicker
              studies={storeStudies}
              loading={storeStudiesLoading}
              selected={selectedStudyUids}
              onSelectedChange={setSelectedStudyUids}
              onRefresh={() => void loadStudies()}
            />
          ) : (
            <QueryFields op={op} form={form} setForm={setForm} />
          )}

          <div className="flex items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => void handleRun()}
              disabled={running || !peerId}
              className={V5_BTN_PRIMARY}
            >
              {running && <Loader2 className="size-3.5 animate-spin" />}
              {t.scu.runBtn[op]}
            </button>
            {running && (
              <span className="text-[11px] text-ink-faint">{t.scu.running}</span>
            )}
          </div>

          {error && (
            <p
              className="rounded-[3px] border border-bad/40 px-2.5 py-1.5 text-[11.5px] text-bad"
              style={{ background: "var(--zone-bad)" }}
            >
              {error}
            </p>
          )}
        </div>
      </Section>

      {echoResult && (
        <Section
          title={`${t.scu.results.title} · C-ECHO`}
          right={
            <span className="mono">
              0x{echoResult.status.toString(16).toUpperCase().padStart(4, "0")} ·{" "}
              {fmtInt(echoResult.elapsed_ms)} ms
            </span>
          }
        >
          <div className="px-[14px] pb-3">
            <StatusText
              tone={echoResult.success ? "ok" : "bad"}
              label={echoResult.message}
            />
          </div>
        </Section>
      )}

      {moveResult && (
        <Section
          title={`${t.scu.results.title} · C-MOVE`}
          right={
            <span className="mono">
              0x{moveResult.status.toString(16).toUpperCase().padStart(4, "0")} ·{" "}
              {fmtInt(moveResult.elapsed_ms)} ms
            </span>
          }
        >
          <div className="flex flex-wrap items-center gap-4 px-[14px] pb-3 text-[12px]">
            <StatusText
              tone={moveResult.status === 0 ? "ok" : "warn"}
              label={`C-MOVE-RSP ${moveResult.status_label}`}
            />
            <span className="num text-ink-muted">
              {t.scu.results.completed}: <b className="text-ink">{moveResult.completed}</b> ·{" "}
              {t.scu.results.failed}: <b className="text-ink">{moveResult.failed}</b>
            </span>
          </div>
        </Section>
      )}

      {getResult && (
        <Section
          title={`${t.scu.results.title} · C-GET`}
          right={
            <span className="mono">
              0x{getResult.status.toString(16).toUpperCase().padStart(4, "0")} ·{" "}
              {fmtInt(getResult.elapsed_ms)} ms
            </span>
          }
        >
          <div className="space-y-2 px-[14px] pb-3 text-[12px]">
            <div className="flex flex-wrap items-center gap-4">
              <StatusText
                tone={getResult.status === 0 ? "ok" : "warn"}
                label={`C-GET-RSP ${getResult.status_label}`}
              />
              <span className="num text-ink-muted">
                {t.scu.results.completed}: <b className="text-ink">{getResult.completed}</b> ·{" "}
                {t.scu.results.failed}: <b className="text-ink">{getResult.failed}</b>
              </span>
            </div>
            {getResult.received_sop_instance_uids.length > 0 && (
              <details className="rounded-[3px] border border-line bg-surface p-2 text-[11px]">
                <summary className="cursor-pointer text-ink-muted">
                  {t.scu.results.receivedSummary(
                    getResult.received_sop_instance_uids.length,
                  )}
                </summary>
                <ul className="mono mt-2 max-h-44 overflow-y-auto pl-4 text-[11px] text-ink-soft">
                  {getResult.received_sop_instance_uids.map((uid) => (
                    <li key={uid} className="truncate">
                      {uid}
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        </Section>
      )}

      {storeResult && <StoreResultSection outcomes={storeResult} />}
      {findResult && <FindResultSection result={findResult} />}
    </div>
  );
}

function StorePicker({
  studies,
  loading,
  selected,
  onSelectedChange,
  onRefresh,
}: {
  studies: StudyRow[];
  loading: boolean;
  selected: Set<string>;
  onSelectedChange: (next: Set<string>) => void;
  onRefresh: () => void;
}) {
  const { t, fmtInt } = useI18n();
  const toggle = (uid: string) => {
    const next = new Set(selected);
    if (next.has(uid)) next.delete(uid);
    else next.add(uid);
    onSelectedChange(next);
  };
  const allSelected = studies.length > 0 && selected.size === studies.length;
  const toggleAll = () => {
    if (allSelected) onSelectedChange(new Set());
    else onSelectedChange(new Set(studies.map((s) => s.study_instance_uid)));
  };
  const selectedInstanceCount = studies
    .filter((s) => selected.has(s.study_instance_uid))
    .reduce((sum, s) => sum + s.instance_count, 0);

  return (
    <Field label={t.scu.store.label} hint={t.scu.store.hint}>
      <div className="rounded-[3px] border border-line bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-2.5 py-1.5 text-[11px]">
          <span className="num text-ink-muted">
            {loading
              ? t.common.loading
              : studies.length === 0
                ? t.scu.store.empty
                : t.scu.store.selectedSummary(
                    selected.size,
                    studies.length,
                    selectedInstanceCount,
                  )}
          </span>
          <span className="flex items-center gap-1.5">
            {studies.length > 0 && (
              <button type="button" onClick={toggleAll} className={V5_BTN_SECONDARY}>
                {allSelected ? t.scu.store.clearAll : t.scu.store.selectAll}
              </button>
            )}
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className={V5_BTN_SECONDARY}
            >
              {t.common.refresh}
            </button>
          </span>
        </div>

        {studies.length > 0 && (
          <div className="max-h-64 overflow-y-auto">
            <table className="v5-table">
              <tbody>
                {studies.map((s) => {
                  const checked = selected.has(s.study_instance_uid);
                  return (
                    <tr
                      key={s.study_instance_uid}
                      onClick={() => toggle(s.study_instance_uid)}
                      className="cursor-pointer"
                    >
                      <td className="w-8">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggle(s.study_instance_uid)}
                          onClick={(e) => e.stopPropagation()}
                        />
                      </td>
                      <td className="text-ink">
                        {s.patient_name || t.scu.store.noPatient}{" "}
                        <span className="mono text-[10.5px] text-ink-faint">
                          {s.patient_id}
                        </span>
                      </td>
                      <td className="text-ink-muted">
                        {s.study_description || t.scu.store.noDesc}
                      </td>
                      <td className="mono w-24 text-[11px] text-ink-faint">
                        {formatDicomDate(s.study_date) || "—"}
                      </td>
                      <td className="mono w-16 text-[11px] text-accent">
                        {s.modalities || "—"}
                      </td>
                      <td className="num w-20">
                        {fmtInt(s.instance_count)} {t.scu.store.instances}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Field>
  );
}

function QueryFields({
  op,
  form,
  setForm,
}: {
  op: Op;
  form: QueryFormState;
  setForm: (f: QueryFormState) => void;
}) {
  const { t } = useI18n();
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <Field label={t.scu.query.root} hint={t.scu.query.rootHint}>
          <Select
            value={form.root}
            onChange={(e) => setForm({ ...form, root: e.target.value as QrRoot })}
            className="w-full"
          >
            <option value="study">{t.scu.query.studyRoot}</option>
            <option value="patient">{t.scu.query.patientRoot}</option>
          </Select>
        </Field>
        <Field label={t.scu.query.level}>
          <Select
            value={form.level}
            onChange={(e) => setForm({ ...form, level: e.target.value as QrLevel })}
            className="w-full"
          >
            <option value="PATIENT">PATIENT</option>
            <option value="STUDY">STUDY</option>
            <option value="SERIES">SERIES</option>
            <option value="IMAGE">IMAGE</option>
          </Select>
        </Field>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <Field label="PatientID">
          <input
            className={`${V5_INPUT_CLASS} mono`}
            value={form.patient_id}
            spellCheck={false}
            onChange={(e) => setForm({ ...form, patient_id: e.target.value })}
          />
        </Field>
        <Field label="PatientName" hint={t.scu.query.patientNameHint}>
          <input
            className={V5_INPUT_CLASS}
            value={form.patient_name}
            spellCheck={false}
            onChange={(e) => setForm({ ...form, patient_name: e.target.value })}
          />
        </Field>
        <Field label="Modality">
          <input
            className={`${V5_INPUT_CLASS} mono`}
            value={form.modality}
            spellCheck={false}
            onChange={(e) => setForm({ ...form, modality: e.target.value })}
          />
        </Field>
        <Field label="StudyDate" hint={t.scu.query.studyDateHint}>
          <input
            className={`${V5_INPUT_CLASS} mono`}
            value={form.study_date}
            spellCheck={false}
            onChange={(e) => setForm({ ...form, study_date: e.target.value })}
          />
        </Field>
        <Field label="StudyInstanceUID">
          <input
            className={`${V5_INPUT_CLASS} mono text-[11px]`}
            value={form.study_instance_uid}
            spellCheck={false}
            onChange={(e) =>
              setForm({ ...form, study_instance_uid: e.target.value })
            }
          />
        </Field>
        <Field label="SeriesInstanceUID">
          <input
            className={`${V5_INPUT_CLASS} mono text-[11px]`}
            value={form.series_instance_uid}
            spellCheck={false}
            onChange={(e) =>
              setForm({ ...form, series_instance_uid: e.target.value })
            }
          />
        </Field>
      </div>

      <Field label={t.scu.query.returnKeys} hint={t.scu.query.returnKeysHint}>
        <input
          className={`${V5_INPUT_CLASS} mono text-[11px]`}
          value={form.return_keys}
          spellCheck={false}
          onChange={(e) => setForm({ ...form, return_keys: e.target.value })}
        />
      </Field>

      {op === "move" && (
        <Field label={t.scu.query.destAe} hint={t.scu.query.destAeHint}>
          <input
            className={`${V5_INPUT_CLASS} mono max-w-xs`}
            value={form.destination_ae}
            maxLength={16}
            spellCheck={false}
            onChange={(e) => setForm({ ...form, destination_ae: e.target.value })}
          />
        </Field>
      )}
    </div>
  );
}

function StoreResultSection({ outcomes }: { outcomes: ScuStoreOutcome[] }) {
  const { t } = useI18n();
  const ok = outcomes.filter((o) => o.success).length;
  return (
    <Section
      title={`${t.scu.results.title} · C-STORE`}
      right={<span>{t.scu.store.resultHeader(ok, outcomes.length)}</span>}
    >
      <div className="overflow-x-auto">
        <table className="v5-table">
          <tbody>
            {outcomes.map((o) => (
              <tr key={o.file}>
                <td className="w-24">
                  <StatusText
                    tone={o.success ? "ok" : "bad"}
                    label={o.success ? "ok" : "err"}
                  />
                </td>
                <td className="mono max-w-[380px] truncate text-[11px] text-ink">
                  {o.file}
                </td>
                <td className="text-ink-muted">{o.message}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Section>
  );
}

function FindResultSection({ result }: { result: ScuFindResult }) {
  const { t } = useI18n();
  const columns = useFindColumns(result.matches);
  return (
    <Section
      title={`${t.scu.results.title} · C-FIND`}
      right={
        <span className="num">
          {t.scu.results.matchesSummary(result.matches.length, result.elapsed_ms)}
        </span>
      }
    >
      <div className="overflow-x-auto">
        <table className="v5-table">
          {columns.length > 0 && (
            <thead>
              <tr>
                {columns.map((c) => (
                  <th key={c}>{c}</th>
                ))}
              </tr>
            </thead>
          )}
          <tbody>
            {result.matches.length === 0 ? (
              <tr>
                <td
                  colSpan={Math.max(1, columns.length)}
                  className="py-6 text-center text-ink-faint"
                >
                  {t.scu.results.noMatches}
                </td>
              </tr>
            ) : (
              result.matches.map((m, idx) => (
                <tr key={idx}>
                  {columns.map((c) => (
                    <td
                      key={c}
                      className={
                        c.endsWith("UID") ? "mono text-[11px] text-ink-soft" : "text-ink"
                      }
                    >
                      {m.fields[c] ?? "—"}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </Section>
  );
}

function useFindColumns(matches: ScuFindMatch[]): string[] {
  return useMemo(() => {
    const seen = new Set<string>();
    for (const m of matches) {
      for (const key of Object.keys(m.fields)) seen.add(key);
    }
    const preferred = [
      "QueryRetrieveLevel",
      "PatientID",
      "PatientName",
      "StudyDate",
      "Modality",
      "ModalitiesInStudy",
      "StudyDescription",
      "SeriesDescription",
      "StudyInstanceUID",
      "SeriesInstanceUID",
      "SOPInstanceUID",
    ];
    const cols: string[] = [];
    for (const p of preferred) {
      if (seen.has(p)) {
        cols.push(p);
        seen.delete(p);
      }
    }
    return [...cols, ...Array.from(seen).sort()];
  }, [matches]);
}
