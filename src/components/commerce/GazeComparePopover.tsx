import { Award, Check, Columns3, Eye, Lightbulb, Star, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { productImage, type Product } from "@/lib/catalog";
import { insightsFor, winners } from "@/lib/insights";
import { fitsSearch, useSearchContext } from "@/lib/searchContext";
import { suggestFromInterest } from "@/lib/interest";
import { rememberComparison } from "@/lib/decisions";

const widthFor = (n: number) => (n > 3 ? 480 : 380); // popover width: room for a 4th column
const GAP = 12;

type Pos = { left: number; top: number; placement: "below" | "above" | "dock" };

/** Union of the compared cards' rectangles (viewport coordinates), or null if none is on screen. */
function cardsRect(ids: string[]) {
  const rects = ids
    .map((id) => document.querySelector(`[data-aoi-type="product-card"][data-aoi-id="${CSS.escape(id)}"]`)?.getBoundingClientRect())
    .filter((r): r is DOMRect => !!r && r.bottom > 0 && r.top < window.innerHeight);
  if (!rects.length) return null;
  return { left: Math.min(...rects.map((r) => r.left)), right: Math.max(...rects.map((r) => r.right)), top: Math.min(...rects.map((r) => r.top)), bottom: Math.max(...rects.map((r) => r.bottom)) };
}

/**
 * The engine's "you're comparing these" suggestion, anchored next to the cards the gaze is bouncing between.
 * Shows the decisive differences inline (price, rating, value, fit with the search query) so most shoppers never
 * need the full table. Fixed overlay + data-gaze-ignore: never moves the grid, never counts as a card look.
 */
export function GazeComparePopover({ items, reason, onOpenFull, onDismiss }: { items: Product[]; reason: string; onOpenFull: () => void; onDismiss: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<Pos | null>(null);
  const [h, setH] = useState(220);
  const ctx = useSearchContext();
  const ids = items.map((p) => p.id);
  // never wider than the screen (phones): 12 px margin on each side
  const W = Math.min(widthFor(items.length), typeof window === "undefined" ? Infinity : window.innerWidth - 24);
  const w = winners(items);
  const alt = suggestFromInterest({ exclude: ids, n: 1, ctx })[0];

  useEffect(() => { rememberComparison(ids, "gaze"); }, [ids.join(",")]); // eslint-disable-line react-hooks/exhaustive-deps

  // follow the cards through scroll/resize; flip above when there is no room below
  useEffect(() => {
    let raf = 0;
    const place = () => {
      const u = cardsRect(ids);
      const vw = window.innerWidth, vh = window.innerHeight;
      if (!u) setPos({ left: (vw - W) / 2, top: vh - h - 24, placement: "dock" });
      else {
        const left = Math.min(Math.max(12, (u.left + u.right) / 2 - W / 2), vw - W - 12);
        if (u.bottom + GAP + h < vh - 12) setPos({ left, top: u.bottom + GAP, placement: "below" });
        else if (u.top - GAP - h > 76) setPos({ left, top: u.top - GAP - h, placement: "above" });
        else setPos({ left, top: Math.max(76, Math.min(vh - h - 12, (u.top + u.bottom) / 2 - h / 2)), placement: "dock" });
      }
    };
    const loop = () => { place(); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [ids.join(","), h, W]); // eslint-disable-line react-hooks/exhaustive-deps

  useLayoutEffect(() => { if (ref.current) setH(ref.current.offsetHeight); });

  if (!pos) return null;
  const best = items.find((p) => p.id === w.value);
  return (
    <div
      ref={ref}
      role="dialog"
      aria-label="Comparison of the products you are looking at"
      data-gaze-ignore
      className="fixed z-40 rounded-2xl bg-surface-elevated/97 p-4 text-ink shadow-xl ring-1 ring-border backdrop-blur fade-up"
      style={{ left: pos.left, top: pos.top, width: W }}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-brand">
          <Eye aria-hidden className="h-3.5 w-3.5" />
          {reason === "comparison" ? (items.length > 2 ? `You're comparing these ${items.length}` : "You're comparing these") : "You keep coming back to these"}
        </p>
        <button type="button" aria-label="Dismiss" onClick={onDismiss} className="-mr-1 -mt-1 grid h-7 w-7 place-items-center rounded-full text-ink-muted hover:bg-muted"><X className="h-3.5 w-3.5" /></button>
      </div>
      <div className="mt-3 grid gap-2" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0,1fr))` }}>
        {items.map((p) => {
          const fit = fitsSearch(p, ctx);
          return (
            <div key={p.id} className={`rounded-xl p-2 ring-1 ${p.id === w.value ? "bg-brand-subtle ring-brand/30" : "ring-border"}`}>
              <img src={productImage(p)} alt="" className="mx-auto aspect-square w-full max-w-16 rounded-lg bg-muted object-cover" width={64} height={64} />
              <p className="mt-1.5 line-clamp-2 text-[12px] font-semibold leading-tight">{p.name}</p>
              <p className="mt-1 text-[12px] font-semibold">${p.price}{w.price === p.id && <span className="ml-1 rounded-full bg-success/10 px-1.5 text-[9px] font-bold uppercase text-success">lowest</span>}</p>
              <p className="flex items-center gap-0.5 text-[11px] text-ink-muted"><Star aria-hidden className="h-3 w-3 fill-rating text-rating" />{p.rating}{w.rating === p.id && <span className="ml-1 rounded-full bg-success/10 px-1.5 text-[9px] font-bold uppercase text-success">top</span>}</p>
              {fit && (
                <p className={`mt-1 flex items-center gap-0.5 text-[10px] font-semibold ${fit.ok ? "text-success" : "text-muted-foreground"}`}>
                  {fit.ok ? <Check aria-hidden className="h-3 w-3" /> : <X aria-hidden className="h-3 w-3" />}
                  {fit.ok ? "Fits your search" : fit.checks.filter((c) => !c.ok).map((c) => c.label).join(", ")}
                </p>
              )}
            </div>
          );
        })}
      </div>
      {best && (
        <p className="mt-3 flex items-center gap-1.5 text-xs text-ink">
          <Award aria-hidden className="h-3.5 w-3.5 shrink-0" />
          <span><strong>{best.name}</strong> is the best value ({insightsFor(best).value}/100 rating per dollar){ctx ? ` for “${ctx.query}”` : ""}.</span>
        </p>
      )}
      {alt && (
        <p className="mt-2 flex items-center gap-1.5 text-[11px] text-ink-muted">
          <Lightbulb aria-hidden className="h-3.5 w-3.5 shrink-0" />
          Also consider <strong className="text-ink">{alt.product.name}</strong> · ${alt.product.price} · {alt.product.rating}★
        </p>
      )}
      <div className="mt-3 flex justify-end gap-2">
        <button type="button" onClick={onDismiss} className="min-h-9 rounded-full px-3 text-xs font-semibold text-muted-foreground hover:text-ink">Not now</button>
        <button type="button" onClick={onOpenFull} className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-ink px-4 text-xs font-semibold text-primary-foreground hover:bg-ink/85"><Columns3 aria-hidden className="h-3.5 w-3.5" />Full comparison</button>
      </div>
    </div>
  );
}
