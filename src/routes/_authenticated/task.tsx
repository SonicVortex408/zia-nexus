import { trackUI } from "@/zia/lib/uiEvents.js";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageShell, btn, btnOutline, card } from "@/components/site/PageShell";
import { simpleMeta } from "@/lib/pages";
import { FICTIONAL_NOTICE } from "@/config/siteContent";
import { readStudy, studyTasks, writeStudy, type StudySession } from "@/lib/study";
import { ensureZiaStore } from "@/lib/ziaData";

export const Route = createFileRoute("/_authenticated/task")({
  head: () => simpleMeta("Study tasks", "Complete shopping tasks for the NEXUS study."),
  component: Tasks,
});

function Tasks() {
  const [tasks, setTasks] = useState<NonNullable<StudySession["tasks"]>>({});
  useEffect(() => setTasks(readStudy().tasks ?? {}), []);
  const update = (id: string, patch: { startedAt?: number; finishedAt?: number }) => {
    const next = { ...tasks, [id]: { ...tasks[id], ...patch } };
    setTasks(next); writeStudy({ tasks: next });
    ensureZiaStore(); // task timings must reach the corpus even after a reload ended the camera session
    if (patch.startedAt) trackUI("task_start", { taskId: id });
    if (patch.finishedAt) trackUI("task_complete", { taskId: id, durationMs: patch.finishedAt - (tasks[id]?.startedAt ?? patch.finishedAt) });
  };
  const allDone = studyTasks.every((t) => tasks[t.id]?.finishedAt);
  return (
    <PageShell eyebrow="Study · Step 3" title="Tasks" intro={`Start a task, complete it in the shop, then come back and mark it finished. ${FICTIONAL_NOTICE}`}>
      <ol className="grid max-w-3xl gap-4">
        {studyTasks.map((t, i) => {
          const s = tasks[t.id];
          return (
            <li key={t.id} className={card}>
              <h2 className="font-semibold text-ink">{i + 1}. {t.title}</h2>
              <p className="mt-1 text-sm text-ink-muted">{t.hint}</p>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                {!s?.startedAt && <button className={btn} onClick={() => update(t.id, { startedAt: Date.now() })}>Start</button>}
                {s?.startedAt && !s.finishedAt && <><Link to="/shop" className={btnOutline}>Open shop</Link><button className={btn} onClick={() => update(t.id, { finishedAt: Date.now() })}>Finish</button></>}
                {s?.finishedAt && s.startedAt && <span className="text-sm text-success">Completed in {Math.round((s.finishedAt - s.startedAt) / 1000)}s</span>}
              </div>
            </li>
          );
        })}
      </ol>
      <Link to="/sus" className={`${btn} mt-8`} disabled={!allDone}>Continue to survey</Link>
    </PageShell>
  );
}
