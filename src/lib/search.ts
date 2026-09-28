/** Small in-house catalog search: ranking, synonyms, plurals, 1-typo tolerance, price phrases. */
import { catalog } from "@/data/catalog";
import type { Product } from "@/data/catalog.types";
import { categoryLabels } from "./catalog";

export const normalize = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9$]+/g, " ").trim();

const singular = (w: string) => (w.length > 4 && w.endsWith("es") && !w.endsWith("ses") ? w.slice(0, -2) : w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w);
const tokens = (s: string) => normalize(s).replace(/\$/g, "").split(" ").filter(Boolean).map(singular);

const synonymGroups = [["earphone", "earbud"], ["bluetooth", "wireless"], ["charger", "charging"], ["watch", "smartwatch"]];
const expand = (t: string) => synonymGroups.find((g) => g.includes(t)) ?? [t];

function within1(a: string, b: string) {
  if (a === b) return true;
  if (a.length < 4 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++edits > 1) return false;
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}

export interface ParsedQuery { text: string; min?: number; max?: number }
export function parseQuery(q: string): ParsedQuery {
  let text = q;
  let min: number | undefined, max: number | undefined;
  const re = /\b(under|below|less than|cheaper than|over|above|more than)\s*\$?\s*(\d+)/gi;
  text = text.replace(re, (_, word: string, n: string) => {
    if (/under|below|less|cheaper/i.test(word)) max = Number(n); else min = Number(n);
    return " ";
  });
  return { text: text.trim(), min, max };
}

interface Indexed { p: Product; name: string; nameTokens: string[]; kw: string[]; cat: string[]; desc: string[] }
const index: Indexed[] = catalog.map((p) => ({
  p,
  name: normalize(p.name),
  nameTokens: tokens(p.name),
  kw: tokens([...p.keywords, ...p.tags].join(" ")),
  cat: tokens(`${categoryLabels[p.category]} ${p.subcategory} ${p.brand}`),
  desc: tokens(`${p.shortDescription} ${p.colorway}`),
}));

const hit = (field: string[], alts: string[], fuzzy: boolean) =>
  field.some((f) => alts.some((a) => (fuzzy ? within1(a, f) : f === a || (a.length >= 3 && f.startsWith(a)))));

function scoreToken(it: Indexed, t: string): number {
  const alts = expand(t);
  for (const fuzzy of [false, true]) {
    const m = fuzzy ? 0.8 : 1;
    if (hit(it.nameTokens, alts, fuzzy)) return 70 * m;
    if (hit(it.kw, alts, fuzzy)) return 60 * m;
    if (hit(it.cat, alts, fuzzy)) return 40 * m;
    if (hit(it.desc, alts, fuzzy)) return 20 * m;
  }
  return 0;
}

export function searchCatalog(q: string, items: Product[] = catalog): Product[] {
  const { text, min, max } = parseQuery(q);
  const allowed = new Set(items.map((p) => p.id));
  const qn = normalize(text);
  const qt = tokens(text);
  const scored: { p: Product; s: number }[] = [];
  for (const it of index) {
    if (!allowed.has(it.p.id)) continue;
    if (min !== undefined && it.p.price <= min) continue;
    if (max !== undefined && it.p.price >= max) continue;
    if (!qt.length) { scored.push({ p: it.p, s: 0 }); continue; }
    let s = 0;
    let ok = true;
    for (const t of qt) { const v = scoreToken(it, t); if (!v) { ok = false; break; } s += v; }
    if (!ok) continue;
    if (it.name === qn) s += 1000; else if (it.name.startsWith(qn)) s += 500;
    scored.push({ p: it.p, s });
  }
  return scored.sort((a, b) => b.s - a.s || a.p.createdOrder - b.p.createdOrder).map((x) => x.p);
}

/** Splits text into [segment, isMatch] pairs for highlighting query tokens. */
export function highlight(text: string, q: string): [string, boolean][] {
  const words = parseQuery(q).text.split(/\s+/).filter((w) => w.length >= 2).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!words.length) return [[text, false]];
  const re = new RegExp(`(${words.join("|")})`, "gi");
  return text.split(re).filter(Boolean).map((part) => [part, re.test(part) && (re.lastIndex = 0, true)] as [string, boolean]).map(([part]) => [part, words.some((w) => new RegExp(`^${w}$`, "i").test(part))]);
}

const RECENT_KEY = "nexus.search.recent.v1";
export function readRecent(): string[] {
  try { return JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]").slice(0, 5); } catch { return []; }
}
export function pushRecent(q: string) {
  const next = [q, ...readRecent().filter((r) => r.toLowerCase() !== q.toLowerCase())].slice(0, 5);
  try { localStorage.setItem(RECENT_KEY, JSON.stringify(next)); } catch { /* storage full */ }
  return next;
}
export function clearRecent() { try { localStorage.removeItem(RECENT_KEY); } catch { /* ignore */ } }

export const popularSearches = ["wireless earbuds", "laptop stand", "power bank", "smartwatch", "charger under 60"];
