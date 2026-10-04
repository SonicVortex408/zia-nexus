/**
 * Screen context from the search bar: the last submitted query becomes the shopper's stated criteria
 * (Refining stage). Comparisons and suggestions are judged against it ("fits your search").
 * Session-scoped, never sent anywhere.
 */
import { useSyncExternalStore } from "react";
import { parseQuery, searchCatalog, type ParsedQuery } from "@/lib/search";
import type { Product } from "@/lib/catalog";

export interface SearchContext { query: string; parsed: ParsedQuery; textIds: string[]; at: number }
const KEY = "nexus.searchContext.v1";
let ctx: SearchContext | null = null;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try { ctx = JSON.parse(sessionStorage.getItem(KEY) ?? "null"); } catch { ctx = null; }
}

export function setSearchContext(query: string) {
  load();
  const q = query.trim();
  if (!q) ctx = null;
  else {
    const parsed = parseQuery(q);
    const textIds = parsed.text ? searchCatalog(parsed.text).map((p) => p.id) : [];
    ctx = { query: q, parsed, textIds, at: Date.now() };
  }
  try { sessionStorage.setItem(KEY, JSON.stringify(ctx)); } catch { /* ignore */ }
  listeners.forEach((l) => l());
}

export function useSearchContext() {
  return useSyncExternalStore(
    (l) => { load(); listeners.add(l); return () => listeners.delete(l); },
    () => (load(), ctx),
    () => null,
  );
}

export interface FitCheck { label: string; ok: boolean }
/** Each stated criterion, checked against one product. */
export function fitsSearch(p: Product, c: SearchContext | null): { ok: boolean; checks: FitCheck[] } | null {
  if (!c) return null;
  const checks: FitCheck[] = [];
  if (c.parsed.text) checks.push({ label: `matches “${c.parsed.text}”`, ok: c.textIds.includes(p.id) });
  if (c.parsed.max != null) checks.push({ label: `under $${c.parsed.max}`, ok: p.price < c.parsed.max });
  if (c.parsed.min != null) checks.push({ label: `over $${c.parsed.min}`, ok: p.price > c.parsed.min });
  return checks.length ? { ok: checks.every((x) => x.ok), checks } : null;
}
