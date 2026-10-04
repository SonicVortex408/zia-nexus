/** Browser-local research session state (participant, tasks, SUS). */
import { studyTaskTargets } from "@/data/catalog";
const KEY = "nexus.study.v1";
export const CALIBRATION_START_EVENT = "nexus:calibration-start";

export interface StudySession {
  consentAt?: string;
  calibratedAt?: string;
  participantId?: string;
  tasks?: Record<string, { startedAt?: number; finishedAt?: number }>;
  sus?: number[];
  feedback?: string;
}

export function readStudy(): StudySession {
  if (typeof window === "undefined") return {};
  try { return JSON.parse(localStorage.getItem(KEY) ?? "{}"); } catch { return {}; }
}
export function writeStudy(patch: Partial<StudySession>) {
  const next = { ...readStudy(), ...patch };
  localStorage.setItem(KEY, JSON.stringify(next));
  return next;
}

/** LOGIC-SEAM: WebGazer — the explicit user gesture that permits camera startup. */
export function requestCalibrationStart() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(CALIBRATION_START_EVENT));
}
/** Withdrawal: clears local telemetry, study session state, study mode and search history. */
export function clearLocalResearchData() {
  ["nexus.study.v1", "nexus.telemetry.v1", "nexus.search.recent.v1"].forEach((k) => localStorage.removeItem(k));
  try { ["nexus.studyMode.v1", "zia:demo"].forEach((k) => sessionStorage.removeItem(k)); } catch { /* ignore */ }
}

export const studyTasks = Object.entries(studyTaskTargets).map(([id, t]) => ({ id, title: t.title, hint: t.hint }));

/** Success criterion per task for the A/B analysis: the correct product reached via this action. */
const TASK_SUCCESS_ACTION: Record<string, "product_view" | "add_to_cart"> = { t3: "add_to_cart" };
export const studyTaskCriteria = Object.fromEntries(
  Object.entries(studyTaskTargets).map(([id, t]) => [id, { answers: t.answers, action: TASK_SUCCESS_ACTION[id] ?? "product_view" }]),
);

/** SUS score (0–100) from ten 1–5 answers. */
export function susScore(answers: number[]) {
  if (answers.length !== 10) return null;
  const sum = answers.reduce((acc, a, i) => acc + (i % 2 === 0 ? a - 1 : 5 - a), 0);
  return sum * 2.5;
}
