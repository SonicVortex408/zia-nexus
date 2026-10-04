/** Task start/finish shared by the Tasks page and the pinned checklist: one implementation, same telemetry. */
import { trackUI } from "@/zia/lib/uiEvents.js";
import { ensureZiaStore } from "@/lib/ziaData";
import { readStudy, studyTasks, writeStudy, type StudySession } from "@/lib/study";

export type TaskState = NonNullable<StudySession["tasks"]>[string];

export function startTask(id: string) {
  const tasks = readStudy().tasks ?? {};
  if (tasks[id]?.startedAt) return;
  writeStudy({ tasks: { ...tasks, [id]: { startedAt: Date.now() } } });
  ensureZiaStore(); // timings must reach the corpus even after a reload ended the camera session
  trackUI("task_start", { taskId: id });
}

export function finishTask(id: string) {
  const tasks = readStudy().tasks ?? {};
  const t = tasks[id];
  if (!t?.startedAt || t.finishedAt) return;
  const finishedAt = Date.now();
  writeStudy({ tasks: { ...tasks, [id]: { ...t, finishedAt } } });
  ensureZiaStore();
  trackUI("task_complete", { taskId: id, durationMs: finishedAt - t.startedAt });
}

/** The task in progress (started, not finished), if any. */
export function activeTaskId(tasks: StudySession["tasks"] = {}) {
  return studyTasks.find((t) => tasks?.[t.id]?.startedAt && !tasks?.[t.id]?.finishedAt)?.id ?? null;
}
