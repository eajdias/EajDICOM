import { useCallback, useEffect, useState } from "react";
import { ChevronDown, ChevronRight, Loader2 } from "lucide-react";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import {
  type InstanceRow,
  type ScanReport,
  type SeriesRow,
  type StudyRow,
  formatError,
  listInstancesForSeries,
  listSeriesForStudy,
  listStudies,
  rescanStore,
  totalInstanceCount,
} from "../lib/api";
import { V5_BTN_PRIMARY } from "../components/Field";
import { Section } from "../components/ds/Section";
import { SourceNote } from "../components/ds/SourceNote";
import { useI18n } from "../lib/i18n";

const KB = 1024;
const MB = 1024 * KB;
const GB = 1024 * MB;

function humanBytes(n: number): string {
  if (n >= GB) return `${(n / GB).toFixed(2)} GB`;
  if (n >= MB) return `${(n / MB).toFixed(1)} MB`;
  if (n >= KB) return `${(n / KB).toFixed(0)} KB`;
  return `${n} B`;
}

function formatDicomDate(d: string | null): string {
  if (!d || d.length !== 8) return d ?? "";
  return `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}`;
}

export function StorePage() {
  const { t, fmtInt } = useI18n();
  const [studies, setStudies] = useState<StudyRow[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastScan, setLastScan] = useState<ScanReport | null>(null);
  const [expandedStudies, setExpandedStudies] = useState<Set<string>>(new Set());
  const [seriesByStudy, setSeriesByStudy] = useState<Record<string, SeriesRow[]>>({});
  const [expandedSeries, setExpandedSeries] = useState<Set<string>>(new Set());
  const [instancesBySeries, setInstancesBySeries] = useState<Record<string, InstanceRow[]>>({});

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [rows, count] = await Promise.all([listStudies(), totalInstanceCount()]);
      setStudies(rows);
      setTotalCount(count);
    } catch (err) {
      setError(formatError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    let unlisten: UnlistenFn | null = null;
    listen<ScanReport>("store/scan-completed", (event) => {
      setLastScan(event.payload);
      void refresh();
    })
      .then((fn) => {
        unlisten = fn;
      })
      .catch((err) => setError(formatError(err)));
    return () => {
      unlisten?.();
    };
  }, [refresh]);

  const handleRescan = async () => {
    setScanning(true);
    setError(null);
    try {
      const report = await rescanStore();
      setLastScan(report);
      await refresh();
    } catch (err) {
      setError(formatError(err));
    } finally {
      setScanning(false);
    }
  };

  const toggleStudy = async (studyUid: string) => {
    const next = new Set(expandedStudies);
    if (next.has(studyUid)) {
      next.delete(studyUid);
      setExpandedStudies(next);
      return;
    }
    next.add(studyUid);
    setExpandedStudies(next);
    if (!seriesByStudy[studyUid]) {
      try {
        const series = await listSeriesForStudy(studyUid);
        setSeriesByStudy((prev) => ({ ...prev, [studyUid]: series }));
      } catch (err) {
        setError(formatError(err));
      }
    }
  };

  const toggleSeries = async (seriesUid: string) => {
    const next = new Set(expandedSeries);
    if (next.has(seriesUid)) {
      next.delete(seriesUid);
      setExpandedSeries(next);
      return;
    }
    next.add(seriesUid);
    setExpandedSeries(next);
    if (!instancesBySeries[seriesUid]) {
      try {
        const instances = await listInstancesForSeries(seriesUid);
        setInstancesBySeries((prev) => ({ ...prev, [seriesUid]: instances }));
      } catch (err) {
        setError(formatError(err));
      }
    }
  };

  return (
    <div>
      <Section
        title={t.store.title}
        right={
          <>
            <span className="num">
              {t.store.indexedLabel(fmtInt(totalCount), fmtInt(studies.length))}
            </span>
            {lastScan && (
              <>
                <span>·</span>
                <span className="num">
                  {t.store.lastScan(
                    lastScan.files_seen,
                    lastScan.files_inserted,
                    lastScan.files_updated,
                    lastScan.files_skipped,
                    lastScan.files_errored,
                    lastScan.elapsed_ms,
                  )}
                </span>
              </>
            )}
            <button
              type="button"
              onClick={() => void handleRescan()}
              disabled={scanning}
              className={V5_BTN_PRIMARY}
            >
              {scanning && <Loader2 className="size-3.5 animate-spin" />}
              {scanning ? t.store.scanningBtn : t.store.rescanBtn}
            </button>
          </>
        }
      >
        <div className="px-[14px] pb-2">
          <SourceNote>{t.store.subtitle}</SourceNote>
          {error && (
            <p
              className="mt-2 rounded-[3px] border border-bad/40 px-2.5 py-1.5 text-[11.5px] text-bad"
              style={{ background: "var(--zone-bad)" }}
            >
              {error}
            </p>
          )}
        </div>

        {loading ? (
          <p className="px-[14px] py-6 text-[11.5px] text-ink-faint">
            {t.common.loading}
          </p>
        ) : studies.length === 0 ? (
          <p className="px-[14px] py-8 text-center text-[11.5px] text-ink-faint">
            {t.store.empty}
          </p>
        ) : (
          <div className="border-t border-line-soft">
            {studies.map((study) => {
              const open = expandedStudies.has(study.study_instance_uid);
              return (
                <div
                  key={study.study_instance_uid}
                  className="border-b border-line-soft last:border-b-0"
                >
                  <button
                    type="button"
                    onClick={() => void toggleStudy(study.study_instance_uid)}
                    className="flex w-full cursor-pointer items-center gap-2.5 border-0 bg-transparent px-[14px] py-[6px] text-left hover:bg-hover"
                  >
                    {open ? (
                      <ChevronDown className="size-3.5 shrink-0 text-accent" />
                    ) : (
                      <ChevronRight className="size-3.5 shrink-0 text-ink-faint" />
                    )}
                    <div className="min-w-0 flex-1">
                      <span className="font-medium text-ink">
                        {study.patient_name || t.store.noPatient}
                      </span>
                      <span className="mono ml-2 text-[11px] text-ink-faint">
                        {study.patient_id}
                      </span>
                      <span className="ml-3 text-[11.5px] text-ink-muted">
                        {study.study_description || t.store.noDesc}
                      </span>
                    </div>
                    <span className="mono shrink-0 text-[11px] text-ink-faint">
                      {formatDicomDate(study.study_date) || "—"}
                    </span>
                    <span className="mono w-16 shrink-0 text-right text-[11px] text-accent">
                      {study.modalities || "—"}
                    </span>
                    <span className="num w-40 shrink-0 text-right text-[11px] text-ink-muted">
                      {fmtInt(study.series_count)} {t.store.seriesWord} ·{" "}
                      <b className="text-ink">{fmtInt(study.instance_count)}</b>{" "}
                      {t.store.instancesWord}
                    </span>
                  </button>

                  {open && (
                    <SeriesList
                      seriesList={seriesByStudy[study.study_instance_uid]}
                      expandedSeries={expandedSeries}
                      onToggleSeries={(uid) => void toggleSeries(uid)}
                      instancesBySeries={instancesBySeries}
                    />
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Section>
    </div>
  );
}

function SeriesList({
  seriesList,
  expandedSeries,
  onToggleSeries,
  instancesBySeries,
}: {
  seriesList: SeriesRow[] | undefined;
  expandedSeries: Set<string>;
  onToggleSeries: (uid: string) => void;
  instancesBySeries: Record<string, InstanceRow[]>;
}) {
  const { t, fmtInt } = useI18n();
  if (!seriesList) {
    return (
      <div className="border-t border-line-soft bg-surface px-9 py-1.5 text-[11px] text-ink-faint">
        {t.store.loadingSeries}
      </div>
    );
  }
  if (seriesList.length === 0) {
    return (
      <div className="border-t border-line-soft bg-surface px-9 py-1.5 text-[11px] text-ink-faint">
        {t.store.noSeries}
      </div>
    );
  }
  return (
    <div className="border-t border-line-soft bg-surface">
      {seriesList.map((series) => {
        const open = expandedSeries.has(series.series_instance_uid);
        return (
          <div
            key={series.series_instance_uid}
            className="border-b border-line-soft last:border-b-0"
          >
            <button
              type="button"
              onClick={() => onToggleSeries(series.series_instance_uid)}
              className="flex w-full cursor-pointer items-center gap-2.5 border-0 bg-transparent py-[5px] pr-[14px] pl-8 text-left hover:bg-hover"
            >
              {open ? (
                <ChevronDown className="size-3.5 shrink-0 text-accent" />
              ) : (
                <ChevronRight className="size-3.5 shrink-0 text-ink-faint" />
              )}
              <span className="min-w-0 flex-1 truncate text-ink-soft">
                {series.series_description || t.store.noDesc}
              </span>
              <span className="mono text-[11px] text-accent">
                {series.modality || "—"}
              </span>
              <span className="num w-28 text-right text-[11px] text-ink-muted">
                {fmtInt(series.instance_count)} {t.store.instancesWord}
              </span>
            </button>
            {open && (
              <InstanceList
                instances={instancesBySeries[series.series_instance_uid]}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

function InstanceList({ instances }: { instances: InstanceRow[] | undefined }) {
  const { t } = useI18n();
  if (!instances) {
    return (
      <div className="border-t border-line-soft bg-canvas py-1.5 pr-[14px] pl-14 text-[11px] text-ink-faint">
        {t.store.loadingInstances}
      </div>
    );
  }
  if (instances.length === 0) {
    return (
      <div className="border-t border-line-soft bg-canvas py-1.5 pr-[14px] pl-14 text-[11px] text-ink-faint">
        {t.store.noInstances}
      </div>
    );
  }
  return (
    <div className="border-t border-line-soft bg-canvas">
      {instances.map((inst) => (
        <div
          key={inst.sop_instance_uid}
          className="flex items-center gap-3 border-b border-line-soft py-[3px] pr-[14px] pl-14 text-[11px] last:border-b-0 hover:bg-hover"
          title={inst.file_path}
        >
          <span className="mono min-w-0 flex-1 truncate text-ink-soft">
            {inst.sop_instance_uid}
          </span>
          <span className="mono hidden truncate text-[10.5px] text-ink-faint md:inline">
            {inst.transfer_syntax_uid}
          </span>
          <span className="num w-20 shrink-0 text-right text-ink-muted">
            {humanBytes(inst.size_bytes)}
          </span>
        </div>
      ))}
    </div>
  );
}
