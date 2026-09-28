/** Browser-local research session state (participant, tasks, SUS). */
import { studyTaskTargets } from "@/data/catalog";
const KEY = "nexus.study.v1";

export interface StudySession {
  consentAt?: string;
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
/** Withdrawal: clears local telemetry, study session state, study mode and search history. */
export function clearLocalResearchData() {
  ["nexus.study.v1", "nexus.telemetry.v1", "nexus.search.recent.v1"].forEach((k) => localStorage.removeItem(k));
  try { sessionStorage.removeItem("nexus.studyMode.v1"); } catch { /* ignore */ }
}

export const studyTasks = Object.entries(studyTaskTargets).map(([id, t]) => ({ id, title: t.title, hint: t.hint }));

/** SUS score (0–100) from ten 1–5 answers. */
export function susScore(answers: number[]) {
  if (answers.length !== 10) return null;
  const sum = answers.reduce((acc, a, i) => acc + (i % 2 === 0 ? a - 1 : 5 - a), 0);
  return sum * 2.5;
}
