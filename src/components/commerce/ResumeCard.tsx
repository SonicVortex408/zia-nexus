import { Link, useRouterState } from "@tanstack/react-router";
import { Columns3, History, X } from "lucide-react";
import { useEffect, useState } from "react";
import { productImage, type Product } from "@/lib/catalog";
import { compare } from "@/lib/insights";
import { startInterestTracking, topLooked } from "@/lib/interest";
import { useStudyMode } from "@/components/seams/StudyMode";
import { subscribeEvents, track } from "@/zia/lib/telemetry.js";
import { trackUI } from "@/zia/lib/uiEvents.js";

const SHOPPING_ROUTES = [/^\/shop$/, /^\/product\//, /^\/search$/, /^\/category\//, /^\/wishlist$/, /^\/cart$/];
const AWAY_TAB_MS = 8000; // tab hidden at least this long
const AWAY_GAZE_MS = 4000; // engine 'abandon' (looked away / inactive) at least this long
const SHOW_MS = 15000;

/**
 * Abandon → Intervene (ZIA framework): when the shopper comes back after switching tabs or looking away, recap
 * what they were deciding between so they do not have to re-find it. Built only from their own gaze history on
 * this device. Adaptive arm only; the static arm logs the counterfactual.
 */
export function ResumeCard() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const adaptive = useStudyMode() === "adaptive";
  const [items, setItems] = useState<Product[] | null>(null);

  useEffect(() => {
    startInterestTracking();
    let hiddenAt: number | null = null;
    let abandonAt: number | null = null;
    const fire = (reason: string, awayMs: number) => {
      const looked = topLooked(3);
      if (!looked.length || !SHOPPING_ROUTES.some((r) => r.test(window.location.pathname))) return;
      track("assist", { kind: "resume", reason, applied: adaptive, ids: looked.map((p) => p.id), awayMs: Math.round(awayMs) });
      if (adaptive) setItems(looked);
    };
    const onVis = () => {
      if (document.visibilityState === "hidden") hiddenAt = performance.now();
      else if (hiddenAt != null) {
        const away = performance.now() - hiddenAt;
        hiddenAt = null;
        if (away >= AWAY_TAB_MS) fire("tab_return", away);
      }
    };
    document.addEventListener("visibilitychange", onVis);
    const off = subscribeEvents((e: { type: string; state?: string; t: number }) => {
      if (e.type !== "intent") return;
      if (e.state === "abandon") abandonAt = e.t;
      else if (abandonAt != null && e.state !== "unknown") {
        const away = e.t - abandonAt;
        abandonAt = null;
        if (away >= AWAY_GAZE_MS) fire("gaze_return", away);
      }
    });
    return () => { document.removeEventListener("visibilitychange", onVis); off(); };
  }, [adaptive]);

  useEffect(() => {
    if (!items) return;
    const t = setTimeout(() => setItems(null), SHOW_MS);
    return () => clearTimeout(t);
  }, [items]);

  if (!items || !SHOPPING_ROUTES.some((r) => r.test(pathname))) return null;
  const close = (reason: string) => { trackUI("assist_dismiss", { aoiId: "resume", reason }); setItems(null); };
  return (
    <aside role="status" data-gaze-ignore aria-label="Pick up where you left off" className="fixed bottom-[7.5rem] left-4 z-40 w-[min(20rem,calc(100vw-2rem))] rounded-2xl bg-surface-elevated/97 p-4 text-ink shadow-xl ring-1 ring-border backdrop-blur fade-up">
      <div className="flex items-start justify-between gap-2">
        <p className="flex items-center gap-1.5 text-sm font-semibold"><History aria-hidden className="h-4 w-4 text-brand" />Welcome back</p>
        <button type="button" aria-label="Dismiss" onClick={() => close("dismiss")} className="-mr-1 -mt-1 grid h-7 w-7 place-items-center rounded-full text-ink-muted hover:bg-muted"><X className="h-3.5 w-3.5" /></button>
      </div>
      <p className="mt-1 text-xs text-ink-muted">You were looking at these. Pick up where you left off:</p>
      <ul className="mt-3 space-y-2">
        {items.map((p) => (
          <li key={p.id}>
            <Link to="/product/$id" params={{ id: p.id }} onClick={() => { trackUI("assist_accept", { aoiId: "resume", reason: "open_product", productId: p.id }); setItems(null); }} className="flex items-center gap-3 rounded-xl p-1.5 hover:bg-muted">
              <img src={productImage(p)} alt="" className="h-10 w-10 rounded-lg bg-muted object-cover" width={40} height={40} />
              <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-semibold">{p.name}</span><span className="text-[11px] text-ink-muted">${p.price} · {p.rating}★</span></span>
            </Link>
          </li>
        ))}
      </ul>
      {items.length >= 2 && (
        <button type="button" onClick={() => { trackUI("assist_accept", { aoiId: "resume", reason: "compare" }); compare.setAll(items.map((p) => p.id), "resume"); setItems(null); }} className="mt-3 inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-full bg-ink px-4 text-xs font-semibold text-primary-foreground hover:bg-ink/85">
          <Columns3 aria-hidden className="h-3.5 w-3.5" />Compare them
        </button>
      )}
    </aside>
  );
}
