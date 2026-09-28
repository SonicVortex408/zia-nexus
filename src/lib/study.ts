/** Browser-local research session state (participant, tasks, SUS). */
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
export function clearLocalResearchData() {
  ["nexus.study.v1", "nexus.telemetry.v1"].forEach((k) => localStorage.removeItem(k));
}

export const studyTasks = [
  { id: "t1", title: "Find a laptop stand under $100", hint: "Use the shop to locate it and open its product page." },
  { id: "t2", title: "Compare two headphones or earbuds", hint: "Open both product pages and decide which you'd buy." },
  { id: "t3", title: "Add a wireless charger to your cart", hint: "Then open the cart to confirm." },
];

/** SUS score (0–100) from ten 1–5 answers. */
export function susScore(answers: number[]) {
  if (answers.length !== 10) return null;
  const sum = answers.reduce((acc, a, i) => acc + (i % 2 === 0 ? a - 1 : 5 - a), 0);
  return sum * 2.5;
}
