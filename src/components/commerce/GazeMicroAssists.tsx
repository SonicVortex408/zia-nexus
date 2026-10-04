import { useRouterState } from "@tanstack/react-router";
import { Filter, RotateCcw, Truck, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { getProduct } from "@/lib/catalog";
import { insightsFor } from "@/lib/insights";
import { useCartTotals } from "@/lib/useCartTotals";
import { useSearchContext } from "@/lib/searchContext";
import { applyFilterSuggestion, hasFilterTarget, suggestFilter, type FilterSuggestion } from "@/lib/filterSuggest";
import { useStudyMode } from "@/components/seams/StudyMode";
import { gazeBus } from "@/zia/lib/gazeBus.js";
import { track } from "@/zia/lib/telemetry.js";
import { trackUI, uiBus } from "@/zia/lib/uiEvents.js";
import { GAZE_CONFIG } from "@/zia/lib/config.js";

// PILOT thresholds (gaze dwell, ms)
const PRICE_DWELL_MS = 1200; // continuous look at/near a card price
const PRICE_NEAR_PX = 40; // webcam gaze is ±40 px at best: "near the price" counts
const READING_MS = 3000; // cumulative reading inside an open details panel
const FILTER_DWELL_MS = 2500; // cumulative gaze on the filter sidebar…
const FILTER_SWITCHES = 2; // …moving between filter groups…
const FILTER_WINDOW_MS = 10000; // …within this window, with no filter change
const FREE_SHIPPING_AT = 75;

type Hit = { kind: "price" | "details" | "filter" | null; id: string | null; el: Element | null };

/** What the stabilised gaze point is on: a card's price (with tolerance), an open details panel, or a filter group. */
function resolve(x: number, y: number): Hit {
  const top = document.elementsFromPoint(x, y).find((el) => !el.closest(GAZE_CONFIG.ignoreSelector));
  if (!top) return { kind: null, id: null, el: null };
  const details = top.closest('[data-aoi-type="product-details"][data-state="open"]');
  if (details) return { kind: "details", id: details.getAttribute("data-aoi-id")?.replace(/-details$/, "") ?? null, el: details };
  const filter = top.closest('[data-aoi-type="filter"]');
  if (filter) return { kind: "filter", id: filter.getAttribute("data-aoi-id"), el: filter };
  const card = top.closest('[data-aoi-type="product-card"]');
  const price = card?.querySelector('[data-aoi-part="price"]');
  if (card && price) {
    const r = price.getBoundingClientRect();
    if (x >= r.left - PRICE_NEAR_PX && x <= r.right + PRICE_NEAR_PX && y >= r.top - PRICE_NEAR_PX && y <= r.bottom + PRICE_NEAR_PX)
      return { kind: "price", id: card.getAttribute("data-aoi-id"), el: price };
  }
  return { kind: null, id: null, el: null };
}

/**
 * Small gaze-triggered helps (adaptive arm; static arm logs them as counterfactuals):
 *  • price hesitation → price context tooltip   • reading small text → enlarge the details panel
 *  • scanning filters without choosing → one-tap filter suggestion
 */
export function GazeMicroAssists() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const adaptive = useStudyMode() === "adaptive";
  const ctx = useSearchContext();
  const { subtotal } = useCartTotals();
  const [priceHint, setPriceHint] = useState<{ id: string; left: number; top: number } | null>(null);
  const [filterTip, setFilterTip] = useState<{ s: FilterSuggestion; left: number; top: number } | null>(null);
  const ctxRef = useRef(ctx);
  ctxRef.current = ctx;

  useEffect(() => {
    let latest: { x: number; y: number } | null = null;
    const off = gazeBus.subscribe((s: { x: number; y: number; fx?: number; fy?: number }) => (latest = { x: s.fx ?? s.x, y: s.fy ?? s.y }));
    let cur: { key: string; since: number } | null = null;
    const reading = new Map<string, number>(); // cardId → ms read while open
    let filterLog: { t: number; id: string; ms: number }[] = [];
    let lastFilterChange = -Infinity;
    const shown = { price: new Set<string>(), reading: new Set<string>(), filterAt: -Infinity };
    let lastT = performance.now();
    const fire = (kind: string, aoiId: string | null, extra: Record<string, unknown> = {}) => {
      track("assist", { kind, reason: "gaze_dwell", applied: adaptive, aoiId: aoiId ?? undefined, ...extra });
      return adaptive;
    };
    // any real filter interaction resets the struggle clock
    const offUi = uiBus.subscribe((e: { type: string }) => {
      if (["filter_change", "sort_change", "category_click"].includes(e.type)) lastFilterChange = performance.now();
    });
    let priceShownId: string | null = null;
    let priceLeftAt: number | null = null;

    const timer = setInterval(() => {
      const now = performance.now();
      const dt = now - lastT;
      lastT = now;
      if (!latest) return;
      const h = resolve(latest.x, latest.y);
      const key = h.kind ? `${h.kind}:${h.id}` : null;
      if (!key) cur = null;
      else if (!cur || cur.key !== key) cur = { key, since: now };

      // 1) price hesitation
      if (h.kind === "price" && h.id && cur && now - cur.since >= PRICE_DWELL_MS && !shown.price.has(h.id)) {
        shown.price.add(h.id);
        if (fire("price_hint", h.id)) {
          const r = h.el!.getBoundingClientRect();
          setPriceHint({ id: h.id, left: Math.min(window.innerWidth - 300, Math.max(8, r.right - 280)), top: Math.max(72, r.top - 96) });
          priceShownId = h.id;
          priceLeftAt = null;
        }
      }
      // hide the price hint 1.5 s after the gaze leaves that price
      if (priceShownId) {
        if (h.kind === "price" && h.id === priceShownId) priceLeftAt = null;
        else if (priceLeftAt == null) priceLeftAt = now;
        else if (now - priceLeftAt > 1500) { priceShownId = null; priceLeftAt = null; setPriceHint(null); }
      }

      // 6) reading assist: cumulative reading inside an open panel
      if (h.kind === "details" && h.id) {
        const ms = (reading.get(h.id) ?? 0) + dt;
        reading.set(h.id, ms);
        if (ms >= READING_MS && !shown.reading.has(h.id)) {
          shown.reading.add(h.id);
          if (fire("reading", h.id)) h.el!.setAttribute("data-reading", "1");
        }
      }

      // 2) filter struggle
      if (h.kind === "filter" && h.id) filterLog.push({ t: now, id: h.id, ms: dt });
      filterLog = filterLog.filter((f) => now - f.t <= FILTER_WINDOW_MS);
      const filterMs = filterLog.reduce((s, f) => s + f.ms, 0);
      const switches = filterLog.reduce((n, f, i) => n + (i && f.id !== filterLog[i - 1].id ? 1 : 0), 0);
      if (filterMs >= FILTER_DWELL_MS && switches >= FILTER_SWITCHES && now - lastFilterChange > FILTER_WINDOW_MS && now - shown.filterAt > 60000 && hasFilterTarget()) {
        const s = suggestFilter(ctxRef.current);
        if (s) {
          shown.filterAt = now;
          filterLog = [];
          if (fire("filter", null, { detail: s.why, suggestion: s.label })) {
            const aside = document.querySelector('[data-aoi-type="filter"]')?.closest("aside")?.getBoundingClientRect();
            setFilterTip({ s, left: aside ? aside.right + 12 : 24, top: aside ? Math.max(90, Math.min(window.innerHeight - 200, aside.top + 120)) : 120 });
          }
        }
      }
    }, 100);
    return () => { off(); offUi(); clearInterval(timer); };
  }, [adaptive]); // eslint-disable-line react-hooks/exhaustive-deps

  // close panels' reading mode when they close (attribute only lives while open)
  useEffect(() => {
    const mo = new MutationObserver((muts) => {
      for (const m of muts) {
        const el = m.target as Element;
        if (m.attributeName === "data-state" && el.getAttribute("data-state") === "closed") el.removeAttribute("data-reading");
      }
    });
    mo.observe(document.body, { subtree: true, attributes: true, attributeFilter: ["data-state"] });
    return () => mo.disconnect();
  }, []);

  useEffect(() => { setPriceHint(null); setFilterTip(null); }, [pathname]);
  useEffect(() => { if (!priceHint) return; const t = setTimeout(() => setPriceHint(null), 6000); return () => clearTimeout(t); }, [priceHint]);
  useEffect(() => { if (!filterTip) return; const t = setTimeout(() => setFilterTip(null), 15000); return () => clearTimeout(t); }, [filterTip]);

  const p = priceHint ? getProduct(priceHint.id) : null;
  const ins = p ? insightsFor(p) : null;
  return (
    <>
      {p && ins && (
        <div role="status" data-gaze-ignore className="pointer-events-none fixed z-40 w-[280px] rounded-xl bg-ink px-3.5 py-3 text-[12px] leading-snug text-primary-foreground shadow-xl fade-up" style={{ left: priceHint!.left, top: priceHint!.top }}>
          <p className="font-semibold">${p.price} · {ins.pricePct <= 0 ? `${-ins.pricePct}% below` : `${ins.pricePct}% above`} the {ins.categoryLabel.toLowerCase()} average (${ins.avgPrice})</p>
          <p className="mt-1.5 flex items-center gap-1.5 text-primary-foreground/80"><Truck aria-hidden className="h-3.5 w-3.5" />{subtotal === 0 ? (p.price >= FREE_SHIPPING_AT ? `Ships free on its own (orders over $${FREE_SHIPPING_AT})` : `Free shipping over $${FREE_SHIPPING_AT}`) : subtotal + p.price >= FREE_SHIPPING_AT ? "Ships free with what's in your cart" : `Free shipping over $${FREE_SHIPPING_AT}`}</p>
          <p className="mt-0.5 flex items-center gap-1.5 text-primary-foreground/80"><RotateCcw aria-hidden className="h-3.5 w-3.5" />30-day returns for a full refund</p>
        </div>
      )}
      {filterTip && (
        <div role="dialog" aria-label="Filter suggestion" data-gaze-ignore className="fixed z-40 w-72 rounded-2xl bg-surface-elevated/97 p-4 text-ink shadow-xl ring-1 ring-border backdrop-blur fade-up" style={{ left: filterTip.left, top: filterTip.top }}>
          <div className="flex items-start justify-between gap-2">
            <p className="flex items-center gap-1.5 text-sm font-semibold"><Filter aria-hidden className="h-4 w-4 text-brand" />Narrow it down?</p>
            <button type="button" aria-label="Dismiss" onClick={() => { trackUI("assist_dismiss", { aoiId: "filter", reason: "filter" }); setFilterTip(null); }} className="-mr-1 -mt-1 grid h-7 w-7 place-items-center rounded-full text-ink-muted hover:bg-muted"><X className="h-3.5 w-3.5" /></button>
          </div>
          <p className="mt-1 text-xs text-ink-muted">{filterTip.s.why}</p>
          <button type="button" onClick={() => { trackUI("assist_accept", { aoiId: "filter", reason: filterTip.s.label }); applyFilterSuggestion(filterTip.s); setFilterTip(null); }} className="mt-3 inline-flex min-h-9 w-full items-center justify-center rounded-full bg-ink px-4 text-xs font-semibold text-primary-foreground hover:bg-ink/85">
            {filterTip.s.label}
          </button>
        </div>
      )}
    </>
  );
}
