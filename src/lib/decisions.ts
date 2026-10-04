/**
 * Comparison memory: which products the shopper compared (manually or via the gaze suggestion). The cart uses it
 * to remind them why they chose an item ("over X: $50 cheaper, 0.1★ lower") — reassurance from their own path.
 */
import { getProduct, type Product } from "@/lib/catalog";

const KEY = "nexus.decisions.v1";
type Comparison = { ids: string[]; source: string; at: number };

function read(): Comparison[] {
  if (typeof window === "undefined") return [];
  try { return JSON.parse(sessionStorage.getItem(KEY) ?? "[]"); } catch { return []; }
}
export function rememberComparison(ids: string[], source: string) {
  const uniq = [...new Set(ids)].filter((id) => getProduct(id));
  if (uniq.length < 2) return;
  const list = read().filter((c) => c.ids.join() !== uniq.join());
  list.push({ ids: uniq, source, at: Date.now() });
  try { sessionStorage.setItem(KEY, JSON.stringify(list.slice(-20))); } catch { /* ignore */ }
}

export interface ChoiceReason { over: Product; points: string[] }
/** Most recent comparison containing `id`, against products NOT in the cart: what made this one win. */
export function choiceReason(id: string, cartIds: string[]): ChoiceReason | null {
  const me = getProduct(id);
  if (!me) return null;
  const c = [...read()].reverse().find((x) => x.ids.includes(id) && x.ids.some((o) => o !== id && !cartIds.includes(o)));
  const other = c && getProduct(c.ids.find((o) => o !== id && !cartIds.includes(o))!);
  if (!other) return null;
  const points: string[] = [];
  const dp = other.price - me.price;
  if (dp > 0) points.push(`$${dp} cheaper`);
  else if (dp < 0) points.push(`$${-dp} more`);
  const dr = Math.round((me.rating - other.rating) * 10) / 10;
  if (dr > 0) points.push(`${dr}★ higher rated`);
  else if (dr < 0) points.push(dr > -0.2 ? "nearly the same rating" : `${-dr}★ lower rated`);
  if (me.reviewCount > other.reviewCount * 1.3) points.push(`${me.reviewCount - other.reviewCount} more reviews`);
  return { over: other, points };
}
