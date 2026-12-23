import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Minus, Search } from "lucide-react";
import {
  type ActivityDirection,
  type ActivityEvent,
  type ActivityFilter,
  type ActivityStatus,
  clearActivity,
  formatError,
  listActivity,
} from "../lib/api";
import {
  V5_BTN_DANGER,
  V5_BTN_SECONDARY,
  V5_INPUT_CLASS,
} from "../components/Field";
import { Pagination } from "../components/Pagination";
import { Select } from "../components/Select";
import { Section } from "../components/ds/Section";
import { SegToggle } from "../components/ds/SegToggle";
import { StatusText, type StatusTone } from "../components/ds/StatusText";
import { useI18n } from "../lib/i18n";
import { useActivityStream } from "../lib/useActivityStream";

const PAGE_SIZE = 50;

function formatTime(ms: number): string {
  const d = new Date(ms);
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  const ss = String(d.getSeconds()).padStart(2, "0");
  const fff = String(d.getMilliseconds()).padStart(3, "0");
  return `${hh}:${mm}:${ss}.${fff}`;
}

function DirectionGlyph({ direction }: { direction: ActivityDirection }) {
  if (direction === "inbound") {
    return <ArrowDownLeft className="inline size-3.5 text-info" aria-label="inbound" />;
  }
  if (direction === "outbound") {
    return <ArrowUpRight className="inline size-3.5 text-accent" aria-label="outbound" />;
  }
  return <Minus className="inline size-3 text-ink-faint" aria-label="info" />;
}

function statusTone(s: ActivityStatus): StatusTone {
  if (s === "success") return "ok";
  if (s === "warning") return "warn";
  if (s === "error") return "bad";
  return "none";
}

const ASSOCIATION_PALETTE = [
  "text-accent",
  "text-info",
  "text-ok",
  "text-ok-lt",
  "text-warn",
  "text-ink",
];

function colourForAssociation(id: string): string {
  let h = 0;
  for (let i = 0; i < id.length; i++) {
    h = (h * 31 + id.charCodeAt(i)) | 0;
  }
  return ASSOCIATION_PALETTE[Math.abs(h) % ASSOCIATION_PALETTE.length];
}

export function ActivityPage() {
  const { t } = useI18n();
  const [events, setEvents] = useState<ActivityEvent[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(0);
  const [paused, setPaused] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [newSincePage1, setNewSincePage1] = useState<number>(0);

  const [confirmingClear, setConfirmingClear] = useState<boolean>(false);
  const confirmTimer = useRef<number | null>(null);

  const [direction, setDirection] = useState<ActivityDirection | "">("");
  const [status, setStatus] = useState<ActivityStatus | "">("");
  const [search, setSearch] = useState<string>("");

  const pausedRef = useRef(paused);
  const pageRef = useRef(page);
  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);
  useEffect(() => {
    pageRef.current = page;
  }, [page]);

  const filter: ActivityFilter = useMemo(
    () => ({
      direction: direction || undefined,
      status: status || undefined,
      search: search.trim() || undefined,
      limit: PAGE_SIZE,
      offset: page * PAGE_SIZE,
    }),
    [direction, status, search, page],
  );

  const fetchPage = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await listActivity(filter);
      setEvents(result.events);
      setTotal(result.total);
      if (page === 0) setNewSincePage1(0);
    } catch (err) {
      setError(formatError(err));
    } finally {
      setLoading(false);
    }
  }, [filter, page]);

  useEffect(() => {
    setPage(0);
  }, [direction, status, search]);

  useEffect(() => {
    void fetchPage();
  }, [fetchPage]);

  useActivityStream((event) => {
    if (pausedRef.current) return;
    if (pageRef.current === 0) {
      setEvents((prev) => {
        if (prev.length && prev[0].id === event.id) return prev;
        const next = [event, ...prev];
        return next.length > PAGE_SIZE ? next.slice(0, PAGE_SIZE) : next;
      });
      setTotal((n) => n + 1);
    } else {
      setNewSincePage1((n) => n + 1);
      setTotal((n) => n + 1);
    }
  }, setError);

  const handleClear = async () => {
    if (!confirmingClear) {
      setConfirmingClear(true);
      if (confirmTimer.current !== null) {
        window.clearTimeout(confirmTimer.current);
      }
      confirmTimer.current = window.setTimeout(() => {
        setConfirmingClear(false);
        confirmTimer.current = null;
      }, 4000);
      return;
    }
    if (confirmTimer.current !== null) {
      window.clearTimeout(confirmTimer.current);
      confirmTimer.current = null;
    }
    setConfirmingClear(false);
    try {
      await clearActivity();
      setEvents([]);
      setTotal(0);
      setPage(0);
      setNewSincePage1(0);
    } catch (err) {
      setError(formatError(err));
    }
  };

  useEffect(() => {
    return () => {
      if (confirmTimer.current !== null) {
        window.clearTimeout(confirmTimer.current);
        confirmTimer.current = null;
      }
    };
  }, []);

  const handleJumpToLatest = () => {
    if (page === 0) void fetchPage();
    else setPage(0);
    setNewSincePage1(0);
  };

  const dirOptions = useMemo(
    () =>
      [
        { id: "" as const, label: t.activity.directions.all },
        { id: "inbound" as const, label: t.activity.directions.inbound },
        { id: "outbound" as const, label: t.activity.directions.outbound },
        { id: "info" as const, label: t.activity.directions.info },
      ] as const,
    [t],
  );

  return (
    <div>
      <Section
        title={t.activity.title}
        right={
          <>
            <span>{t.activity.rightNote}</span>
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className={
                paused
                  ? "cursor-pointer rounded-[3px] border border-warn bg-surface-2 px-2.5 py-[3px] text-[11px] text-warn"
                  : V5_BTN_SECONDARY
              }
            >
              {paused ? t.activity.resume : t.activity.pause}
            </button>
            <button
              type="button"
              onClick={() => void fetchPage()}
              disabled={loading}
              className={V5_BTN_SECONDARY}
            >
              {t.common.refresh}
            </button>
            <button
              type="button"
              onClick={() => void handleClear()}
              className={
                confirmingClear
                  ? "cursor-pointer rounded-[3px] border border-bad bg-bad px-2.5 py-[3px] text-[11px] font-semibold text-canvas"
                  : V5_BTN_DANGER
              }
            >
              {confirmingClear ? t.activity.confirmClear : t.activity.clear}
            </button>
          </>
        }
      >
        <div className="space-y-2 px-[14px] pb-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <SegToggle
              ariaLabel={t.activity.cols.dir}
              options={dirOptions}
              value={direction}
              onChange={(id) => setDirection(id)}
            />
            <Select
              value={status}
              onChange={(e) => setStatus(e.target.value as ActivityStatus | "")}
              className="w-36"
            >
              <option value="">{t.activity.statuses.all}</option>
              <option value="info">{t.activity.statuses.info}</option>
              <option value="success">{t.activity.statuses.success}</option>
              <option value="warning">{t.activity.statuses.warning}</option>
              <option value="error">{t.activity.statuses.error}</option>
            </Select>
            <div className="relative min-w-[200px] flex-1 max-w-md">
              <Search className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-ink-faint" />
              <input
                type="text"
                placeholder={t.activity.searchPlaceholder}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className={`${V5_INPUT_CLASS} pl-7`}
              />
            </div>
            {paused && (
              <span className="ml-auto text-[11px] text-warn">
                {t.activity.pausedHint}
              </span>
            )}
          </div>

          {newSincePage1 > 0 && page !== 0 && (
            <button
              type="button"
              onClick={handleJumpToLatest}
              className="w-full cursor-pointer rounded-[3px] border border-accent/60 bg-surface px-3 py-1 text-[11.5px] text-accent hover:bg-hover"
            >
              {t.activity.newEventsBanner(newSincePage1)}
            </button>
          )}

          {error && (
            <p
              className="rounded-[3px] border border-bad/40 px-2.5 py-1.5 text-[11.5px] text-bad"
              style={{ background: "var(--zone-bad)" }}
            >
              {error}
            </p>
          )}

          <Pagination
            total={total}
            pageSize={PAGE_SIZE}
            page={page}
            onPageChange={setPage}
          />
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-label={t.activity.title}
          className="overflow-x-auto"
        >
          <table className="v5-table">
            <thead>
              <tr>
                <th className="w-28">{t.activity.cols.time}</th>
                <th className="w-10">{t.activity.cols.dir}</th>
                <th className="w-36">{t.activity.cols.peer}</th>
                <th className="w-32">{t.activity.cols.command}</th>
                <th className="w-24">{t.activity.cols.status}</th>
                <th>{t.activity.cols.message}</th>
              </tr>
            </thead>
            <tbody>
              {events.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-ink-faint">
                    {loading ? t.common.loading : t.activity.empty}
                  </td>
                </tr>
              ) : (
                events.map((e) => (
                  <tr key={e.id} title={`association ${e.association_id}`}>
                    <td className="mono text-[11px] text-ink-faint">
                      {formatTime(e.timestamp_ms)}
                    </td>
                    <td>
                      <DirectionGlyph direction={e.direction} />
                    </td>
                    <td className="mono text-[11px]">
                      {e.peer_ae_title ? (
                        <span className={colourForAssociation(e.association_id)}>
                          {e.peer_ae_title}
                        </span>
                      ) : (
                        <span className="text-ink-faint">—</span>
                      )}
                    </td>
                    <td className="mono text-[11px] text-ink">
                      {e.command ?? "—"}
                    </td>
                    <td>
                      <StatusText tone={statusTone(e.status)} label={e.status} />
                    </td>
                    <td className="text-ink-soft">{e.message}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  );
}
