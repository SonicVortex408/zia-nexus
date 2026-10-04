import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageShell, btn, btnOutline, card } from "@/components/site/PageShell";
import { simpleMeta } from "@/lib/pages";
import { FICTIONAL_NOTICE } from "@/config/siteContent";
import { readStudy, studyTasks, subscribeStudy, type StudySession } from "@/lib/study";
import { activeTaskId, finishTask, startTask } from "@/lib/studyTasks";

export const Route = createFileRoute("/_authenticated/task")({
  head: () => simpleMeta("Study tasks", "Complete shopping tasks for the NEXUS study."),
  component: Tasks,
});

function Tasks() {
  const [tasks, setTasks] = useState<NonNullable<StudySession["tasks"]>>({});
  useEffect(() => {
    const sync = () => setTasks(readStudy().tasks ?? {});
    sync();
    return subscribeStudy(sync); // the pinned checklist can start/finish tasks from other pages
  }, []);
  const active = activeTaskId(tasks);
  const allDone = studyTasks.every((t) => tasks[t.id]?.finishedAt);
  return (
    <PageShell eyebrow="Study · Step 3" title="Tasks" intro={`Start a task, then do it in the shop. The checklist stays pinned in the corner on every shop page, so you can finish it there. ${FICTIONAL_NOTICE}`}>
      <ol className="grid max-w-3xl gap-4">
        {studyTasks.map((t, i) => {
          const s = tasks[t.id];
          return (
            <li key={t.id} className={card}>
              <h2 className="font-semibold text-ink">{i + 1}. {t.title}</h2>
              <p className="mt-1 text-sm text-ink-muted">{t.hint}</p>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                {!s?.startedAt && <button className={btn} disabled={Boolean(active)} onClick={() => startTask(t.id)}>Start</button>}
                {!s?.startedAt && active && <span className="text-xs text-muted-foreground">Finish the current task first.</span>}
                {s?.startedAt && !s.finishedAt && <><Link to="/shop" className={btnOutline}>Open shop</Link><button className={btn} onClick={() => finishTask(t.id)}>Finish</button></>}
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
