/** Browser-local research session state (participant, tasks, SUS). */
import { studyTaskTargets } from "@/data/catalog";
const KEY = "nexus.study.v1";
export const CALIBRATION_START_EVENT = "nexus:calibration-start";

export interface StudySession {
  consentAt?: string;
  consentVersion?: string; // which consent text was agreed to
  consentRole?: "researcher" | "participant";
  calibratedAt?: string;
  participantId?: string;
  /** arm, kept with the participant number so it survives closing the browser (sessionStorage alone did not) */
  studyMode?: "adaptive" | "static";
  tasks?: Record<string, { startedAt?: number; finishedAt?: number }>;
  sus?: number[];
  feedback?: string;
}

export function readStudy(): StudySession {
  if (typeof window === "undefined") return {};
  try { return JSON.parse(localStorage.getItem(KEY) ?? "{}"); } catch { return {}; }
}
/** Bump when the consent text changes materially: earlier agreements must be renewed before the camera starts. */
export const CONSENT_VERSION = "3"; // 3: recordings are uploaded to the study database
export const hasCurrentConsent = (s: StudySession = readStudy()) => Boolean(s.consentAt) && s.consentVersion === CONSENT_VERSION;

/** Where "My study" continues from, the same for researchers and participants. */
export function nextStudyStep(s: StudySession = readStudy()): "/consent" | "/participant" | "/calibrate" | "/task" {
  if (!hasCurrentConsent(s)) return "/consent";
  if (!s.participantId) return "/participant";
  if (!s.calibratedAt) return "/calibrate";
  return "/task";
}
export const STUDY_CHANGE_EVENT = "nexus:study-change";
export function writeStudy(patch: Partial<StudySession>) {
  const next = { ...readStudy(), ...patch };
  localStorage.setItem(KEY, JSON.stringify(next));
  window.dispatchEvent(new Event(STUDY_CHANGE_EVENT)); // task page and pinned checklist stay in sync
  return next;
}
/** Re-run fn whenever the study session changes (this tab or another). */
export function subscribeStudy(fn: () => void) {
  const onStorage = (e: StorageEvent) => { if (e.key === KEY) fn(); };
  window.addEventListener(STUDY_CHANGE_EVENT, fn);
  window.addEventListener("storage", onStorage);
  return () => { window.removeEventListener(STUDY_CHANGE_EVENT, fn); window.removeEventListener("storage", onStorage); };
}

/**
 * Lab-machine participant counter. Survives "Delete my data" on purpose (it holds no personal data), so the next
 * participant on this machine gets the next number and counterbalancing keeps alternating arms.
 */
const COUNTER_KEY = "nexus.lab.lastParticipant";
export const formatParticipantId = (n: number) => `P-${String(n).padStart(3, "0")}`;
export function nextParticipantId() {
  try { return formatParticipantId((parseInt(localStorage.getItem(COUNTER_KEY) ?? "0", 10) || 0) + 1); } catch { return formatParticipantId(1); }
}
export function claimParticipantNumber(n: number) {
  try { if (n > (parseInt(localStorage.getItem(COUNTER_KEY) ?? "0", 10) || 0)) localStorage.setItem(COUNTER_KEY, String(n)); } catch { /* ignore */ }
}

/** LOGIC-SEAM: WebGazer — the explicit user gesture that permits camera startup. */
export function requestCalibrationStart() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(CALIBRATION_START_EVENT));
}
/** Withdrawal: clears local telemetry, study session state, study mode and search history. */
export function clearLocalResearchData() {
  ["nexus.study.v1", "nexus.telemetry.v1", "nexus.search.recent.v1"].forEach((k) => localStorage.removeItem(k));
  try { ["zia:studyMode", "zia:sessionId", "zia:demo"].forEach((k) => sessionStorage.removeItem(k)); } catch { /* ignore */ }
}

/**
 * Researcher reset for this machine: numbering starts again at P-001 and the current participant, group and
 * study progress are cleared. Recordings already in this browser are kept unless `recordings` is true.
 */
export function resetParticipantsOnThisMachine({ recordings = false } = {}) {
  try { localStorage.removeItem(COUNTER_KEY); } catch { /* ignore */ }
  try { localStorage.removeItem("nexus.study.v1"); } catch { /* ignore */ }
  try { ["zia:studyMode", "zia:sessionId", "zia:demo"].forEach((k) => sessionStorage.removeItem(k)); } catch { /* ignore */ }
  if (recordings) {
    try { Object.keys(localStorage).filter((k) => k.startsWith("zia:events") || k === "nexus.telemetry.v1").forEach((k) => localStorage.removeItem(k)); } catch { /* ignore */ }
  }
  window.dispatchEvent(new Event(STUDY_CHANGE_EVENT));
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
