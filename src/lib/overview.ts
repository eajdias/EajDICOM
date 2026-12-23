// Pure helpers for the Overview page.

import type { ActivityEvent, StudyRow, WorklistEntry } from "./api";

/** Studies and instance count read from the local store. */
export interface StoreSummary {
  studies: StudyRow[];
  instanceCount: number;
}

/** Event and error counts for the last 24 hours of activity. */
export interface ActivitySummary {
  total24h: number;
  errors24h: number;
}

/** Health of one peer, taken from its latest C-ECHO result. */
export interface PeerHealth {
  status: "success" | "error";
  timestampMs: number;
  message: string;
}

export interface SetupStep {
  id: "peer" | "study" | "mcp";
  done: boolean;
  required: boolean;
}

/** Local calendar day as a DICOM DA value (YYYYMMDD). */
export function dicomDay(date: Date): string {
  const yyyy = String(date.getFullYear()).padStart(4, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}${mm}${dd}`;
}

/** Worklist steps scheduled for `day` (YYYYMMDD), earliest first. */
export function worklistForDay(
  entries: WorklistEntry[],
  day: string,
): WorklistEntry[] {
  return entries
    .filter((entry) => entry.scheduled_procedure_step_start_date === day)
    .sort((a, b) =>
      (a.scheduled_procedure_step_start_time ?? "").localeCompare(
        b.scheduled_procedure_step_start_time ?? "",
      ),
    );
}

/** Newest studies first, up to `count`. Undated studies sort last. */
export function latestStudies(studies: StudyRow[], count: number): StudyRow[] {
  return [...studies]
    .sort((a, b) => (b.study_date ?? "").localeCompare(a.study_date ?? ""))
    .slice(0, count);
}

export function peerHealthFromEcho(
  success: boolean,
  message: string,
  timestampMs: number,
): PeerHealth {
  return { status: success ? "success" : "error", timestampMs, message };
}

export function peerHealthFromActivity(event: ActivityEvent): PeerHealth | null {
  if (event.command !== "C-ECHO-RSP" || event.direction !== "inbound") {
    return null;
  }
  if (event.status !== "success" && event.status !== "error") {
    return null;
  }
  return {
    status: event.status,
    timestampMs: event.timestamp_ms,
    message: event.message,
  };
}

export function setupSteps(input: {
  peerCount: number;
  studyCount: number;
  mcpRunning: boolean;
}): SetupStep[] {
  return [
    { id: "peer", done: input.peerCount > 0, required: true },
    { id: "study", done: input.studyCount > 0, required: true },
    { id: "mcp", done: input.mcpRunning, required: false },
  ];
}

export function setupComplete(steps: SetupStep[]): boolean {
  return steps.every((step) => step.done || !step.required);
}

/** Local wall-clock time as HH:MM:SS. */
export function formatClock(timestampMs: number): string {
  const d = new Date(timestampMs);
  return [d.getHours(), d.getMinutes(), d.getSeconds()]
    .map((part) => String(part).padStart(2, "0"))
    .join(":");
}

/** DICOM DA value (YYYYMMDD) as YYYY-MM-DD. */
export function formatDicomDate(value: string): string {
  return /^\d{8}$/.test(value)
    ? `${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)}`
    : value;
}

/** DICOM TM value (HHMMSS with optional fraction) as HH:MM. */
export function formatDicomTime(value: string | null): string | null {
  if (value === null || !/^\d{4}/.test(value)) return null;
  return `${value.slice(0, 2)}:${value.slice(2, 4)}`;
}
