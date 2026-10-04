import { useRouterState } from "@tanstack/react-router";
import { ChevronDown, ChevronUp, HelpCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { useAdaptations, startAdaptationLog } from "@/lib/adaptationLog";
import { useStudyMode } from "@/components/seams/StudyMode";

const SHOPPING_ROUTES = [/^\/shop$/, /^\/product\//, /^\/search$/, /^\/category\//, /^\/wishlist$/, /^\/cart$/, /^\/checkout$/];
const ago = (t: number) => { const s = Math.round((Date.now() - t) / 1000); return s < 60 ? `${s}s ago` : `${Math.round(s / 60)} min ago`; };

/**
 * "Why did this change?" — every adaptation, with the evidence in plain words. Nothing changes silently
 * (the deck's opaque-gating gap). Adaptive arm only: the static arm never adapts.
 */
export function WhyChangedPanel() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const adaptive = useStudyMode() === "adaptive";
  const list = useAdaptations();
  const [open, setOpen] = useState(false);
  const [, tick] = useState(0);
  useEffect(() => { startAdaptationLog(); }, []);
  useEffect(() => { if (!open) return; const t = setInterval(() => tick((n) => n + 1), 15000); return () => clearInterval(t); }, [open]);
  if (!adaptive || !list.length || !SHOPPING_ROUTES.some((r) => r.test(pathname))) return null;
  return (
    <div data-gaze-ignore className="fixed bottom-[4.75rem] left-4 z-40 flex w-[min(22rem,calc(100vw-2rem))] flex-col-reverse items-start">
      <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="inline-flex items-center gap-1.5 rounded-full bg-surface-elevated/95 px-3 py-1.5 text-xs font-semibold text-ink shadow ring-1 ring-border backdrop-blur hover:bg-muted">
        <HelpCircle aria-hidden className="h-3.5 w-3.5 text-brand" />Why did this change?
        <span className="rounded-full bg-ink px-1.5 text-[10px] text-primary-foreground">{list.length}</span>
        {open ? <ChevronDown aria-hidden className="h-3.5 w-3.5" /> : <ChevronUp aria-hidden className="h-3.5 w-3.5" />}
      </button>
      {open && (
        <div className="mb-2 max-h-[60vh] w-full overflow-y-auto rounded-2xl bg-surface-elevated/97 p-3 text-ink shadow-xl ring-1 ring-border backdrop-blur">
          <p className="px-1 pb-2 text-[11px] text-muted-foreground">Everything the shop adjusted for you, newest first. It reacts only to where you look and what you do here; nothing leaves this device.</p>
          <ol className="space-y-2">
            {list.map((a) => (
              <li key={a.id} className="rounded-xl bg-muted/50 p-2.5">
                <p className="flex items-start justify-between gap-2 text-[13px] font-semibold leading-snug">{a.title}<span className="shrink-0 text-[10px] font-normal text-muted-foreground">{ago(a.at)}</span></p>
                <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[11px] text-ink-muted">{a.why.map((w) => <li key={w}>{w}</li>)}</ul>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
