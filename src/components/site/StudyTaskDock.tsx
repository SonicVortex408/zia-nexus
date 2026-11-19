import { Link, useRouterState } from "@tanstack/react-router";
import { Check, ChevronDown, ChevronUp, ClipboardList } from "lucide-react";
import { useEffect, useState } from "react";
import { hasCurrentConsent, readStudy, studyTasks, subscribeStudy, type StudySession } from "@/lib/study";
import { activeTaskId, finishTask, startTask } from "@/lib/studyTasks";

/** Pages where participants actually shop; the checklist follows them there so they never have to go back to /task. */
const SHOPPING_ROUTES = [/^\/shop$/, /^\/product\//, /^\/search$/, /^\/category\//, /^\/cart$/, /^\/checkout$/, /^\/wishlist$/, /^\/order-confirmation$/];
const COLLAPSE_KEY = "nexus.taskDock.collapsed";

/**
 * Pinned study checklist. Fixed overlay (never in the page flow, so product-card AOIs and the layout do not move)
 * and data-gaze-ignore, so looking at it never counts as looking at a product.
 */
export function StudyTaskDock() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [study, setStudy] = useState<StudySession>({});
  const [userToggled, setUserToggled] = useState<boolean | null>(null);
  // phones: the open checklist would cover most of the screen, so it starts collapsed
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    const on = () => setNarrow(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  useEffect(() => {
    const sync = () => setStudy(readStudy());
    sync();
    try { const v = sessionStorage.getItem(COLLAPSE_KEY); if (v != null) setUserToggled(v === "1"); } catch { /* ignore */ }
    return subscribeStudy(sync);
  }, []);

  const tasks = study.tasks ?? {};
  const inStudy = Boolean(hasCurrentConsent(study) && study.participantId && !study.sus);
  if (!inStudy || !SHOPPING_ROUTES.some((r) => r.test(pathname))) return null;

  // cart/checkout: start collapsed so the order summary (and its hesitation help) stays visible
  const isCheckoutFlow = /^\/(cart|checkout)$/.test(pathname);
  const isCollapsed = userToggled ?? (isCheckoutFlow || narrow);
  const active = activeTaskId(tasks);
  const done = studyTasks.filter((t) => tasks[t.id]?.finishedAt).length;
  const allDone = done === studyTasks.length;
  const toggle = () => {
    const next = !isCollapsed;
    setUserToggled(next);
    try { sessionStorage.setItem(COLLAPSE_KEY, next ? "1" : "0"); } catch { /* ignore */ }
  };

  return (
    <aside
      data-gaze-ignore
      aria-label="Study tasks"
      className={`fixed right-4 z-40 rounded-2xl bg-surface-elevated/95 text-ink shadow-lg ring-1 ring-border backdrop-blur ${
        // phones: collapsed it is a small pill beside the gaze chip; opened it sits above the chip
        isCollapsed ? "bottom-4 w-auto sm:w-[min(20rem,calc(100vw-2rem))]" : "bottom-[3.25rem] w-[calc(100vw-2rem)] sm:bottom-4 sm:w-[min(20rem,calc(100vw-2rem))]"
      }`}
    >
      <button type="button" onClick={toggle} aria-expanded={!isCollapsed} className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left sm:px-4 sm:py-3">
        <span className="flex items-center gap-2 text-sm font-semibold">
          <ClipboardList aria-hidden className="h-4 w-4 text-brand" />
          <span className={isCollapsed ? "max-sm:sr-only" : undefined}>Study tasks</span>
          <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-ink-muted">{done}/{studyTasks.length}</span>
        </span>
        {isCollapsed ? <ChevronUp aria-hidden className="h-4 w-4" /> : <ChevronDown aria-hidden className="h-4 w-4" />}
      </button>
      {!isCollapsed && (
        <div className="border-t border-border px-4 pb-4 pt-3">
          <ol className="space-y-3">
            {studyTasks.map((t, i) => {
              const s = tasks[t.id];
              const isActive = active === t.id;
              return (
                <li key={t.id} className={isActive ? "rounded-xl bg-brand-subtle p-2.5" : "px-0.5"}>
                  <div className="flex items-start gap-2">
                    <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px] font-bold ${s?.finishedAt ? "bg-success text-primary-foreground" : isActive ? "bg-brand text-primary-foreground" : "bg-muted text-ink-muted"}`}>
                      {s?.finishedAt ? <Check aria-hidden className="h-3 w-3" /> : i + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className={`text-[13px] font-medium leading-snug ${s?.finishedAt ? "text-muted-foreground line-through" : ""}`}>{t.title}</p>
                      {isActive && <p className="mt-1 text-xs text-ink-muted">{t.hint}</p>}
                      {s?.finishedAt && s.startedAt && <p className="text-[11px] text-success">Done in {Math.round((s.finishedAt - s.startedAt) / 1000)}s</p>}
                    </div>
                  </div>
                  {isActive && (
                    <button type="button" onClick={() => finishTask(t.id)} className="mt-2 inline-flex min-h-9 w-full items-center justify-center rounded-full bg-ink px-4 text-xs font-semibold text-primary-foreground hover:bg-ink/85">
                      I've finished this task
                    </button>
                  )}
                  {!s?.startedAt && !active && studyTasks.findIndex((x) => !tasks[x.id]?.startedAt) === i && (
                    <button type="button" onClick={() => startTask(t.id)} className="mt-2 inline-flex min-h-9 w-full items-center justify-center rounded-full border border-border px-4 text-xs font-semibold hover:bg-muted">
                      Start task {i + 1}
                    </button>
                  )}
                </li>
              );
            })}
          </ol>
          {allDone ? (
            <Link to="/sus" className="mt-4 inline-flex min-h-9 w-full items-center justify-center rounded-full bg-ink px-4 text-xs font-semibold text-primary-foreground hover:bg-ink/85">
              Continue to survey
            </Link>
          ) : (
            <Link to="/task" className="mt-3 block text-center text-[11px] font-medium text-muted-foreground underline-offset-2 hover:text-ink hover:underline">
              Open full task list
            </Link>
          )}
        </div>
      )}
    </aside>
  );
}
