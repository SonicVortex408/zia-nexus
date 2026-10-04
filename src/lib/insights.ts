/**
 * Decision support computed ONLY from the static catalog (src/data/catalog.ts): no invented urgency, no fake
 * social proof. Used by the card panel, the product page "How it compares", and the compare tray.
 */
import { useSyncExternalStore } from "react";
import { catalog, getProduct, categoryLabels, type Product } from "@/lib/catalog";
import { trackUI } from "@/zia/lib/uiEvents.js";
import { rememberComparison } from "@/lib/decisions";

const byCategory = new Map<string, Product[]>();
for (const p of catalog) byCategory.set(p.category, [...(byCategory.get(p.category) ?? []), p]);

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

/** Higher = more rating per dollar within the category (0–100). */
function valueScore(p: Product, peers: Product[]) {
  const ratio = (x: Product) => x.rating / Math.log2(2 + x.price);
  const vals = peers.map(ratio);
  const min = Math.min(...vals), max = Math.max(...vals);
  return max > min ? Math.round(((ratio(p) - min) / (max - min)) * 100) : 50;
}

export interface Insights {
  categoryLabel: string;
  peers: number;
  ratingRank: number; // 1 = best rated in category
  pricePct: number; // negative = cheaper than category average
  avgPrice: number;
  avgRating: number;
  value: number;
  bestValueInCategory: boolean;
  mostReviewed: boolean;
}

export function insightsFor(p: Product): Insights {
  const peers = byCategory.get(p.category) ?? [p];
  const avgPrice = avg(peers.map((x) => x.price));
  const sortedByRating = [...peers].sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
  const value = valueScore(p, peers);
  return {
    categoryLabel: categoryLabels[p.category],
    peers: peers.length,
    ratingRank: sortedByRating.findIndex((x) => x.id === p.id) + 1,
    pricePct: Math.round(((p.price - avgPrice) / avgPrice) * 100),
    avgPrice: Math.round(avgPrice),
    avgRating: Math.round(avg(peers.map((x) => x.rating)) * 10) / 10,
    value,
    bestValueInCategory: peers.every((x) => x.id === p.id || valueScore(x, peers) <= value),
    mostReviewed: peers.every((x) => x.reviewCount <= p.reviewCount),
  };
}

/** Closest alternatives: same subcategory first, then category, nearest in price. */
export function similarProducts(p: Product, n = 2) {
  const peers = (byCategory.get(p.category) ?? []).filter((x) => x.id !== p.id);
  return [...peers]
    .sort((a, b) => Number(b.subcategory === p.subcategory) - Number(a.subcategory === p.subcategory) || Math.abs(a.price - p.price) - Math.abs(b.price - p.price))
    .slice(0, n);
}

/** Specs shared by all the given products (for an aligned comparison table). */
export function sharedSpecKeys(products: Product[], max = 4) {
  if (!products.length) return [];
  return Object.keys(products[0].specs).filter((k) => products.every((p) => k in p.specs)).slice(0, max);
}

/** Per-row winner for a comparison: best rating, lowest price, most reviews. */
export function winners(products: Product[]) {
  const best = (f: (p: Product) => number, dir: 1 | -1) => products.reduce((a, b) => (dir * (f(b) - f(a)) > 0 ? b : a)).id;
  return products.length
    ? { price: best((p) => p.price, -1), rating: best((p) => p.rating, 1), reviews: best((p) => p.reviewCount, 1), value: best((p) => insightsFor(p).value, 1) }
    : { price: "", rating: "", reviews: "", value: "" };
}

// ── compare list (session-scoped, max 4) ───────────────────────────────────────
const KEY = "nexus.compare.v1";
const MAX = 4;
let ids: string[] = [];
let loaded = false;
const listeners = new Set<() => void>();
function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try { ids = JSON.parse(sessionStorage.getItem(KEY) ?? "[]").filter((id: string) => getProduct(id)); } catch { ids = []; }
}
function set(next: string[]) {
  ids = next;
  try { sessionStorage.setItem(KEY, JSON.stringify(ids)); } catch { /* ignore */ }
  listeners.forEach((l) => l());
}
export const compare = {
  toggle(id: string, source = "manual") {
    load();
    if (ids.includes(id)) return set(ids.filter((x) => x !== id));
    trackUI("compare_add", { productId: id, cardId: id, reason: source });
    set([...ids.filter((x) => x !== id), id].slice(-MAX));
  },
  setAll(next: string[], source: string) {
    load();
    rememberComparison(next, source);
    trackUI("compare_open", { aoiId: "compare", reason: source, productIds: next });
    set(next.slice(0, MAX));
  },
  clear() { set([]); },
  get: () => (load(), ids),
};
const NO_IDS: string[] = [];
export function useCompare() {
  return useSyncExternalStore(
    (l) => { load(); listeners.add(l); return () => listeners.delete(l); },
    () => (load(), ids),
    () => NO_IDS,
  );
}
