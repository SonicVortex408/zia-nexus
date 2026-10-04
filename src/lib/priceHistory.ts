/**
 * Price history for the cart inspector. The catalog is fictional sample data with no real price history, so this is
 * SIMULATED: deterministic per product (seeded by id), so every participant sees the same series, and always labelled
 * as study sample data in the UI. It ends at the current catalog price. Prices move in steps (list price, short
 * promotions), and the current price is not always the lowest: no invented "lowest ever" urgency.
 */
import type { Product } from "@/lib/catalog";

export interface PricePoint { t: number; label: string; price: number }
export interface PriceHistory { points: PricePoint[]; low: number; high: number; avg: number; vsAvgPct: number; atLow: boolean; weeks: number }

const WEEKS = 26;

function seeded(id: string) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function priceHistory(p: Product, now = Date.now()): PriceHistory {
  const r = seeded(p.id);
  // earlier list price: −8 % … +15 % of today's price
  const list = Math.round(p.price * (1 + (r() * 0.23 - 0.08)));
  const prices = Array.from({ length: WEEKS }, () => list);
  // one list-price change about halfway, and 1–2 short promotions
  const change = 8 + Math.floor(r() * 10);
  const later = Math.round((list + p.price) / 2);
  for (let w = change; w < WEEKS; w++) prices[w] = later;
  const promos = 1 + Math.floor(r() * 2);
  for (let k = 0; k < promos; k++) {
    const at = 2 + Math.floor(r() * (WEEKS - 5));
    const len = 1 + Math.floor(r() * 2);
    const off = 0.1 + r() * 0.12;
    for (let w = at; w < Math.min(WEEKS - 1, at + len); w++) prices[w] = Math.round(prices[w] * (1 - off));
  }
  prices[WEEKS - 1] = p.price;
  const day = 86400000;
  const points = prices.map((price, i) => {
    const t = now - (WEEKS - 1 - i) * 7 * day;
    return { t, price, label: new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric" }) };
  });
  const low = Math.min(...prices), high = Math.max(...prices);
  const avg = Math.round(prices.reduce((a, b) => a + b, 0) / prices.length);
  return { points, low, high, avg, vsAvgPct: Math.round(((p.price - avg) / avg) * 100), atLow: p.price <= low, weeks: WEEKS };
}
