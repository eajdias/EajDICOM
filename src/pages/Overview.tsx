import { ArrowDownLeft, ArrowUpRight, Check, Circle, Minus } from "lucide-react";
import type { ActivityDirection, ActivityStatus } from "../lib/api";
import { KpiCard } from "../components/ds/KpiCard";
import { Section } from "../components/ds/Section";
import { StatusText, type StatusTone } from "../components/ds/StatusText";
import { Strip } from "../components/ds/Strip";
import { useI18n } from "../lib/i18n";
import type { PageId } from "../lib/navigation";
import {
  dicomDay,
  formatClock,
  formatDicomDate,
  formatDicomTime,
  latestStudies,
  setupComplete,
  setupSteps,
  worklistForDay,
} from "../lib/overview";
import { useOverviewData } from "../lib/useOverviewData";

interface OverviewPageProps {
  onNavigate: (page: PageId) => void;
}

const LINK_BTN =
  "cursor-pointer border-0 bg-transparent p-0 text-[10.5px] text-ink-muted underline hover:text-ink disabled:cursor-not-allowed disabled:text-ink-faint";

function statusTone(s: ActivityStatus): StatusTone {
  if (s === "success") return "ok";
  if (s === "warning") return "warn";
  if (s === "error") return "bad";
  return "none";
}

function DirArrow({ dir }: { dir: ActivityDirection }) {
  if (dir === "inbound") {
    return <ArrowDownLeft className="inline size-3.5 text-info" aria-label="in" />;
  }
  if (dir === "outbound") {
    return <ArrowUpRight className="inline size-3.5 text-accent" aria-label="out" />;
  }
  return <Minus className="inline size-3 text-ink-faint" aria-label="info" />;
}

export function OverviewPage({ onNavigate }: OverviewPageProps) {
  const { t, fmtInt } = useI18n();
  const data = useOverviewData();
  const nowMs = Date.now();

  const formatRel = (timestampMs: number) => {
    const minutes = Math.floor(Math.max(0, nowMs - timestampMs) / 60_000);
    if (minutes < 1) return t.overview.relative.now;
    if (minutes < 60) return t.overview.relative.min(minutes);
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return t.overview.relative.hour(hours);
    return t.overview.relative.day(Math.floor(hours / 24));
  };

  const steps =
    data.peers && data.store && data.mcp
      ? setupSteps({
          peerCount: data.peers.length,
          studyCount: data.store.studies.length,
          mcpRunning: data.mcp.state === "running",
        })
      : null;

  const scpOk = Boolean(data.scp?.listening && data.scp.bind_port !== null);
  const scpVal =
    data.scp === null
      ? null
      : scpOk
        ? `:${data.scp.bind_port}`
        : t.overview.kpi.scpDown;
  const scpSub =
    data.scp === null
      ? t.common.loading
      : scpOk
        ? `${t.overview.kpi.scpListening} · ${data.scp.ae_title}`
        : t.overview.kpi.scpDownSub;

  const mcpVal =
    data.mcp === null
      ? null
      : data.mcp.state === "running"
        ? `:${data.mcp.bind_port}`
        : data.mcp.state === "failed"
          ? t.overview.kpi.mcpFailed
          : t.overview.kpi.mcpDisabled;
  const mcpTone: StatusTone =
    data.mcp?.state === "running"
      ? "ok"
      : data.mcp?.state === "failed"
        ? "bad"
        : "none";
  const mcpSub =
    data.mcp === null
      ? t.common.loading
      : data.mcp.state === "running"
        ? data.mcp.bind_addr
        : data.mcp.state === "failed"
          ? data.mcp.reason
          : t.overview.kpi.mcpSubDisabled;

  const peersList = data.peers ?? [];
  const testedPeers = peersList.filter((p) => Boolean(data.peerHealth[p.ae_title]));
  const okPeers = testedPeers.filter(
    (p) => data.peerHealth[p.ae_title]?.status === "success",
  );
  const peersTone: StatusTone =
    data.peers === null
      ? "none"
      : peersList.length === 0
        ? "warn"
        : testedPeers.length > 0 && okPeers.length < testedPeers.length
          ? "bad"
          : okPeers.length > 0
            ? "ok"
            : "none";

  const todayEntries =
    data.worklist === null
      ? null
      : worklistForDay(data.worklist, dicomDay(new Date()));

  const actTone: StatusTone =
    data.activity === null
      ? "none"
      : data.activity.errors24h > 0
        ? "warn"
        : data.activity.total24h > 0
          ? "ok"
          : "none";

  return (
    <div>
      {/* Faixa superior de KPIs 1:1 com zscan-omnichannel */}
      <Strip
        left={
          <>
            <KpiCard
              label={t.overview.kpi.scp}
              value={scpVal}
              sub={scpSub}
              tone={data.scp === null ? "none" : scpOk ? "ok" : "bad"}
              onClick={() => onNavigate("settings")}
            />
            <KpiCard
              label={t.overview.kpi.mcp}
              value={mcpVal}
              sub={mcpSub}
              tone={mcpTone}
              onClick={() => onNavigate("mcp")}
            />
            <KpiCard
              label={t.overview.kpi.peers}
              value={data.peers === null ? null : fmtInt(data.peers.length)}
              unit={t.overview.kpi.peersUnit}
              sub={
                data.peers === null
                  ? t.common.loading
                  : t.overview.kpi.peersSub(okPeers.length, testedPeers.length)
              }
              tone={peersTone}
              onClick={() => onNavigate("peers")}
            />
          </>
        }
        right={
          <>
            <KpiCard
              label={t.overview.kpi.store}
              value={data.store === null ? null : fmtInt(data.store.instanceCount)}
              unit={t.overview.kpi.storeUnit}
              sub={
                data.store === null
                  ? t.common.loading
                  : t.overview.kpi.storeSub(fmtInt(data.store.studies.length))
              }
              tone={data.store && data.store.instanceCount > 0 ? "ok" : "none"}
              onClick={() => onNavigate("store")}
            />
            <KpiCard
              label={t.overview.kpi.worklist}
              value={todayEntries === null ? null : fmtInt(todayEntries.length)}
              unit={t.overview.kpi.worklistUnit}
              sub={
                data.worklist === null
                  ? t.common.loading
                  : t.overview.kpi.worklistSub(fmtInt(data.worklist.length))
              }
              tone={todayEntries && todayEntries.length > 0 ? "ok" : "none"}
              onClick={() => onNavigate("worklist")}
            />
            <KpiCard
              label={t.overview.kpi.activity}
              value={data.activity === null ? null : fmtInt(data.activity.total24h)}
              unit={t.overview.kpi.activityUnit}
              sub={
                data.activity === null
                  ? t.common.loading
                  : t.overview.kpi.activitySub(fmtInt(data.activity.errors24h))
              }
              tone={actTone}
              onClick={() => onNavigate("activity")}
            />
          </>
        }
      />

      {data.error && (
        <div
          className="border-b border-line px-[14px] py-2 text-[11.5px] text-bad"
          style={{ background: "var(--zone-bad)" }}
        >
          {data.error}
        </div>
      )}

      {steps && !setupComplete(steps) && (
        <Section
          title={t.overview.checklist.title}
          right={
            <>
              <button
                type="button"
                onClick={() => onNavigate("scu")}
                className={LINK_BTN}
              >
                {t.overview.actions.sendEcho}
              </button>
              <span>·</span>
              <button
                type="button"
                onClick={() => void data.rescan()}
                disabled={data.rescanning}
                className={LINK_BTN}
              >
                {data.rescanning
                  ? t.overview.actions.rescanning
                  : t.overview.actions.rescan}
              </button>
            </>
          }
        >
          <ul className="m-0 flex flex-wrap gap-x-6 gap-y-1.5 px-[14px] pb-2.5 list-none">
            {steps.map((step) => {
              const label =
                step.id === "peer"
                  ? t.overview.checklist.peer
                  : step.id === "study"
                    ? t.overview.checklist.study
                    : t.overview.checklist.mcp;
              const page: PageId =
                step.id === "peer"
                  ? "peers"
                  : step.id === "study"
                    ? "store"
                    : "mcp";
              return (
                <li key={step.id} className="flex items-center gap-2 text-[11.5px]">
                  {step.done ? (
                    <Check className="size-3.5 shrink-0 text-ok" />
                  ) : (
                    <Circle className="size-3 shrink-0 text-ink-faint" />
                  )}
                  <span className={step.done ? "text-ink-faint line-through" : "text-ink-soft"}>
                    {label}
                  </span>
                  {!step.done && (
                    <button
                      type="button"
                      onClick={() => onNavigate(page)}
                      className="cursor-pointer border-0 bg-transparent p-0 text-[10.5px] text-accent underline hover:opacity-85"
                    >
                      {t.common.open}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </Section>
      )}

      {/* Nível 2: Fluxo DIMSE recente + Saúde dos Peers */}
      <div className="grid grid-cols-1 border-b border-line lg:grid-cols-2">
        <Section
          className="border-b lg:border-b-0"
          title={t.overview.feed.title}
          right={
            <>
              <span>{t.overview.feed.right}</span>
              <span>·</span>
              <button
                type="button"
                onClick={() => onNavigate("scu")}
                className={LINK_BTN}
              >
                {t.overview.actions.sendEcho}
              </button>
              <span>·</span>
              <button
                type="button"
                onClick={() => onNavigate("activity")}
                className={LINK_BTN}
              >
                {t.overview.feed.openActivity}
              </button>
            </>
          }
        >
          {data.feed === null ? (
            <p className="px-[14px] py-4 text-[11px] text-ink-faint">
              {t.common.loading}
            </p>
          ) : data.feed.length === 0 ? (
            <p className="px-[14px] py-5 text-[11px] text-ink-faint">
              {t.overview.feed.empty}
            </p>
          ) : (
            <div className="overflow-x-auto pb-1">
              <table className="v5-table">
                <thead>
                  <tr>
                    <th className="w-20">{t.overview.feed.cols.time}</th>
                    <th className="w-8">{t.overview.feed.cols.dir}</th>
                    <th className="w-28">{t.overview.feed.cols.command}</th>
                    <th className="w-24">{t.overview.feed.cols.peer}</th>
                    <th className="w-20">{t.overview.feed.cols.status}</th>
                    <th>{t.overview.feed.cols.message}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.feed.slice(0, 10).map((ev) => (
                    <tr key={ev.id}>
                      <td className="mono text-[11px] text-ink-faint">
                        {formatClock(ev.timestamp_ms)}
                      </td>
                      <td>
                        <DirArrow dir={ev.direction} />
                      </td>
                      <td className="mono text-[11px] text-ink">
                        {ev.command ?? "—"}
                      </td>
                      <td className="mono text-[11px] text-accent">
                        {ev.peer_ae_title ?? "—"}
                      </td>
                      <td>
                        <StatusText tone={statusTone(ev.status)} label={ev.status} />
                      </td>
                      <td
                        className="max-w-[240px] truncate text-ink-soft"
                        title={ev.message}
                      >
                        {ev.message}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Section>

        <Section
          className="border-b-0 lg:border-l lg:border-line"
          title={t.overview.peers.title}
          right={
            <>
              <button
                type="button"
                disabled={!data.peers || data.peers.length === 0 || data.checkingPeers}
                onClick={() => void data.checkAllPeers()}
                className={LINK_BTN}
              >
                {data.checkingPeers
                  ? t.overview.actions.checkingAll
                  : t.overview.actions.checkAll}
              </button>
              <span>·</span>
              <button
                type="button"
                onClick={() => onNavigate("peers")}
                className={LINK_BTN}
              >
                {t.overview.peers.openPeers}
              </button>
            </>
          }
        >
          {data.peers === null ? (
            <p className="px-[14px] py-4 text-[11px] text-ink-faint">
              {t.common.loading}
            </p>
          ) : data.peers.length === 0 ? (
            <p className="px-[14px] py-5 text-[11px] text-ink-faint">
              {t.overview.peers.empty}
            </p>
          ) : (
            <div className="overflow-x-auto pb-1">
              <table className="v5-table">
                <thead>
                  <tr>
                    <th>{t.overview.peers.cols.name}</th>
                    <th>{t.overview.peers.cols.ae}</th>
                    <th>{t.overview.peers.cols.endpoint}</th>
                    <th>{t.overview.peers.cols.status}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.peers.map((peer) => {
                    const h = data.peerHealth[peer.ae_title];
                    const tone: StatusTone = !h
                      ? "none"
                      : h.status === "success"
                        ? "ok"
                        : "bad";
                    const label = !h
                      ? t.overview.peers.noEcho
                      : h.status === "success"
                        ? t.overview.peers.echoOk(formatRel(h.timestampMs))
                        : t.overview.peers.echoFail(formatRel(h.timestampMs));
                    return (
                      <tr key={peer.id} title={h?.message}>
                        <td className="text-ink">{peer.name}</td>
                        <td className="mono text-[11px] text-accent">
                          {peer.ae_title}
                        </td>
                        <td className="mono text-[11px] text-ink-muted">
                          {peer.host}:{peer.port}
                        </td>
                        <td>
                          <StatusText tone={tone} label={label} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Section>
      </div>

      {/* Nível 3: Estudos recentes + Worklist de hoje */}
      <div className="grid grid-cols-1 lg:grid-cols-2">
        <Section
          className="border-b lg:border-b-0"
          title={t.overview.studies.title}
          right={
            <>
              <button
                type="button"
                disabled={data.rescanning}
                onClick={() => void data.rescan()}
                className={LINK_BTN}
              >
                {data.rescanning
                  ? t.overview.actions.rescanning
                  : t.overview.actions.rescan}
              </button>
              <span>·</span>
              <button
                type="button"
                onClick={() => onNavigate("store")}
                className={LINK_BTN}
              >
                {t.overview.studies.openStore}
              </button>
            </>
          }
        >
          {data.store === null ? (
            <p className="px-[14px] py-4 text-[11px] text-ink-faint">
              {t.common.loading}
            </p>
          ) : data.store.studies.length === 0 ? (
            <p className="px-[14px] py-5 text-[11px] text-ink-faint">
              {t.overview.studies.empty}
            </p>
          ) : (
            <div className="overflow-x-auto pb-1">
              <table className="v5-table">
                <thead>
                  <tr>
                    <th className="w-24">{t.overview.studies.cols.date}</th>
                    <th>{t.overview.studies.cols.patient}</th>
                    <th>{t.overview.studies.cols.desc}</th>
                    <th className="w-16">{t.overview.studies.cols.mod}</th>
                    <th className="num w-16">{t.overview.studies.cols.instances}</th>
                  </tr>
                </thead>
                <tbody>
                  {latestStudies(data.store.studies, 8).map((st) => (
                    <tr key={st.study_instance_uid}>
                      <td className="mono text-[11px] text-ink-faint">
                        {st.study_date
                          ? formatDicomDate(st.study_date)
                          : t.overview.studies.noDate}
                      </td>
                      <td className="max-w-[160px] truncate text-ink">
                        {st.patient_name ?? st.patient_id}
                      </td>
                      <td className="max-w-[180px] truncate text-ink-muted">
                        {st.study_description ?? t.overview.studies.noDesc}
                      </td>
                      <td className="mono text-[11px] text-accent">
                        {st.modalities ?? "—"}
                      </td>
                      <td className="num">{fmtInt(st.instance_count)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Section>

        <Section
          className="border-b-0 lg:border-l lg:border-line"
          title={t.overview.worklist.title}
          right={
            <>
              <button
                type="button"
                onClick={() => onNavigate("worklist")}
                className={LINK_BTN}
              >
                {t.overview.actions.newWorklist}
              </button>
              <span>·</span>
              <button
                type="button"
                onClick={() => onNavigate("worklist")}
                className={LINK_BTN}
              >
                {t.overview.worklist.openWorklist}
              </button>
            </>
          }
        >
          {todayEntries === null ? (
            <p className="px-[14px] py-4 text-[11px] text-ink-faint">
              {t.common.loading}
            </p>
          ) : todayEntries.length === 0 ? (
            <p className="px-[14px] py-5 text-[11px] text-ink-faint">
              {t.overview.worklist.empty}
            </p>
          ) : (
            <div className="overflow-x-auto pb-1">
              <table className="v5-table">
                <thead>
                  <tr>
                    <th className="w-20">{t.overview.worklist.cols.time}</th>
                    <th>{t.overview.worklist.cols.patient}</th>
                    <th className="w-16">{t.overview.worklist.cols.mod}</th>
                    <th>{t.overview.worklist.cols.station}</th>
                  </tr>
                </thead>
                <tbody>
                  {todayEntries.map((entry) => (
                    <tr key={entry.id}>
                      <td className="mono text-[11px] text-ink-soft">
                        {formatDicomTime(entry.scheduled_procedure_step_start_time) ??
                          t.overview.worklist.noTime}
                      </td>
                      <td className="text-ink">{entry.patient_name}</td>
                      <td className="mono text-[11px] text-accent">
                        {entry.modality}
                      </td>
                      <td className="mono text-[11px] text-ink-muted">
                        {entry.scheduled_station_ae_title}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Section>
      </div>
    </div>
  );
}
