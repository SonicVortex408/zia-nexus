/**
 * Zero-click interest profile: built only from where the shopper LOOKED (card dwell from the gaze engine) plus
 * product views — no clicks, no typing. Decays with a 3-minute half-life so it follows the current goal.
 * Lives in memory/sessionStorage on this device; never uploaded.
 */
import { useEffect, useState } from "react";
import { subscribeEvents } from "@/zia/lib/telemetry.js";
import { catalog, getProduct, categoryLabels, type Product } from "@/lib/catalog";
import { insightsFor } from "@/lib/insights";
import { fitsSearch, type SearchContext } from "@/lib/searchContext";

const KEY = "nexus.interest.v1";
const HALF_LIFE_MS = 180_000;
const VIEW_WEIGHT_MS = 1500; // opening a product page ≈ 1.5 s of looking
type Entry = { ms: number; at: number };
let scores: Record<string, Entry> = {};
let started = false;
let version = 0;
const listeners = new Set<() => void>();

const decayed = (e: Entry, now: number) => e.ms * Math.pow(0.5, (now - e.at) / HALF_LIFE_MS);
function add(id: string, ms: number) {
  if (!getProduct(id)) return;
  const now = Date.now();
  const cur = scores[id];
  scores[id] = { ms: (cur ? decayed(cur, now) : 0) + ms, at: now };
  version++;
  try { sessionStorage.setItem(KEY, JSON.stringify(scores)); } catch { /* ignore */ }
  listeners.forEach((l) => l());
}

/** Starts listening to the gaze/telemetry stream once (client only). */
export function startInterestTracking() {
  if (started || typeof window === "undefined") return;
  started = true;
  try { scores = JSON.parse(sessionStorage.getItem(KEY) ?? "{}"); } catch { scores = {}; }
  subscribeEvents((e: { type: string; aoiType?: string; aoiId?: string; dwellMs?: number; action?: string; productId?: string }) => {
    if (e.type === "aoi_visit" && e.aoiType === "product-card" && e.aoiId && (e.dwellMs ?? 0) >= 250) add(e.aoiId, e.dwellMs!);
    else if (e.type === "ui" && e.action === "product_view" && e.productId) add(e.productId, VIEW_WEIGHT_MS);
  });
}

export interface Suggestion { product: Product; reason: string }

/** Unseen products from the subcategories the shopper looked at most; better value and search fit rank higher. */
export function suggestFromInterest({ exclude = [], n = 3, ctx = null }: { exclude?: string[]; n?: number; ctx?: SearchContext | null } = {}): Suggestion[] {
  const now = Date.now();
  const seen = Object.entries(scores).map(([id, e]) => ({ p: getProduct(id)!, w: decayed(e, now) })).filter((x) => x.p && x.w > 200);
  if (!seen.length) return [];
  const sub: Record<string, number> = {}, cat: Record<string, number> = {};
  for (const { p, w } of seen) { sub[p.subcategory] = (sub[p.subcategory] ?? 0) + w; cat[p.category] = (cat[p.category] ?? 0) + w; }
  const total = seen.reduce((s, x) => s + x.w, 0);
  const seenIds = new Set(seen.map((x) => x.p.id));
  const ranked = catalog
    .filter((p) => !seenIds.has(p.id) && !exclude.includes(p.id))
    .map((p) => {
      const fit = fitsSearch(p, ctx);
      const score = (sub[p.subcategory] ?? 0) / total + 0.3 * ((cat[p.category] ?? 0) / total) + 0.25 * (insightsFor(p).value / 100) + (fit?.ok ? 0.4 : 0);
      return { p, score };
    })
    .filter((x) => x.score > 0.3)
    .sort((a, b) => b.score - a.score)
    .slice(0, n);
  const topSub = Object.entries(sub).sort((a, b) => b[1] - a[1])[0]?.[0];
  return ranked.map(({ p }) => ({
    product: p,
    reason: p.subcategory === topSub ? `Because you looked at ${topSub}s` : `Popular in ${categoryLabels[p.category]}`,
  }));
}

/** Re-renders when the interest profile changes (throttled to 1 Hz). */
export function useInterestVersion() {
  const [v, setV] = useState(0);
  useEffect(() => {
    startInterestTracking();
    let pending = false;
    const l = () => { if (pending) return; pending = true; setTimeout(() => { pending = false; setV(version); }, 1000); };
    listeners.add(l);
    setV(version);
    return () => { listeners.delete(l); };
  }, []);
  return v;
}

/** The products the shopper looked at most recently/longest (for "pick up where you left off"). */
export function topLooked(n = 3): Product[] {
  const now = Date.now();
  return Object.entries(scores)
    .map(([id, e]) => ({ p: getProduct(id), w: decayed(e, now) }))
    .filter((x): x is { p: Product; w: number } => !!x.p && x.w > 300)
    .sort((a, b) => b.w - a.w)
    .slice(0, n)
    .map((x) => x.p);
}

/** Snapshot ordering for a page: products similar to what was looked at first (stable; untouched if no interest). */
export function orderByInterest(items: Product[]): { items: Product[]; personalised: boolean; topic?: string } {
  const now = Date.now();
  const seen = Object.entries(scores).map(([id, e]) => ({ p: getProduct(id), w: decayed(e, now) })).filter((x): x is { p: Product; w: number } => !!x.p && x.w > 300);
  if (seen.length < 2) return { items, personalised: false };
  const sub: Record<string, number> = {}, cat: Record<string, number> = {};
  for (const { p, w } of seen) { sub[p.subcategory] = (sub[p.subcategory] ?? 0) + w; cat[p.category] = (cat[p.category] ?? 0) + w; }
  const total = seen.reduce((s, x) => s + x.w, 0);
  const aff = (p: Product) => ((sub[p.subcategory] ?? 0) + 0.3 * (cat[p.category] ?? 0)) / total;
  const ranked = items.map((p, i) => ({ p, i, a: aff(p) })).sort((x, y) => (y.a > 0.05 || x.a > 0.05 ? y.a - x.a : 0) || x.i - y.i).map((x) => x.p);
  const topic = Object.entries(sub).sort((a, b) => b[1] - a[1])[0]?.[0];
  return { items: ranked, personalised: ranked.some((p, i) => p !== items[i]), topic };
}
