/**
 * Filter-struggle → one-tap filter. Pages with filters register their setter; the gaze micro-assist proposes a
 * patch (price range / rating) derived from the search query and what the shopper looked at, and applies it on tap.
 */
import { priceRanges } from "@/lib/catalog";
import type { CatalogFilterState } from "@/lib/catalogFilters";
import { topLooked } from "@/lib/interest";
import type { SearchContext } from "@/lib/searchContext";
import { trackUI } from "@/zia/lib/uiEvents.js";

type Target = { get: () => CatalogFilterState; set: (f: CatalogFilterState) => void };
let target: Target | null = null;
export function registerFilterTarget(t: Target | null) { target = t; }
export const hasFilterTarget = () => !!target;

const rangeFor = (price: number) => (price < 50 ? priceRanges[0] : price <= 150 ? priceRanges[1] : price <= 300 ? priceRanges[2] : priceRanges[3]);

export interface FilterSuggestion { label: string; why: string; patch: Partial<CatalogFilterState> }
export function suggestFilter(ctx: SearchContext | null): FilterSuggestion | null {
  const cur = target?.get();
  if (!cur) return null;
  if (ctx?.parsed.max != null && !cur.priceFilters.length) {
    const r = rangeFor(Math.max(1, ctx.parsed.max - 1));
    return { label: `Show ${r}`, why: `You searched for “${ctx.query}”.`, patch: { priceFilters: [r] } };
  }
  const looked = topLooked(5);
  if (looked.length >= 2) {
    const prices = looked.map((p) => p.price).sort((a, b) => a - b);
    const r = rangeFor(prices[Math.floor(prices.length / 2)]);
    if (!cur.priceFilters.includes(r)) return { label: `Show ${r}`, why: `Most products you looked at are in this price range.`, patch: { priceFilters: [r] } };
    const avg = looked.reduce((s, p) => s + p.rating, 0) / looked.length;
    if (avg >= 4.5 && cur.rating < 4) return { label: "Show 4★ & up", why: "You've been looking at highly rated products.", patch: { rating: 4 } };
  }
  return null;
}
export function applyFilterSuggestion(s: FilterSuggestion) {
  if (!target) return;
  trackUI("filter_change", { filter: Object.keys(s.patch).join(","), value: s.label, source: "gaze_suggestion" });
  target.set({ ...target.get(), ...s.patch });
}
