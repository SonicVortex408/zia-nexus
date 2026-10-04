/**
 * "Why did this change?" — every adaptation the system made, in plain language with the evidence behind it
 * (fixation, search pattern, predicted time saved). Answers the opaque-gating gap: nothing changes silently.
 */
import { useSyncExternalStore } from "react";
import { subscribeEvents } from "@/zia/lib/telemetry.js";
import { getProduct } from "@/lib/catalog";

export interface Adaptation { id: string; at: number; title: string; why: string[] }
const KEY = "nexus.adaptations.v1";
let entries: Adaptation[] = [];
let started = false;
const listeners = new Set<() => void>();
const lastGate = new Map<string, Record<string, unknown>>();
const name = (id?: string) => (id ? getProduct(id)?.name ?? id : "a product");
const sec = (ms: unknown) => `${(Number(ms) / 1000).toFixed(1)} s`;

function push(title: string, why: string[]) {
  // the same change repeated within 10 minutes is one entry (e.g. personalised order on each page entry)
  const dup = entries.findIndex((e) => e.title === title && Date.now() - e.at < 600_000);
  if (dup >= 0) entries = [{ ...entries[dup], at: Date.now(), why }, ...entries.filter((_, i) => i !== dup)];
  else entries = [{ id: `${Date.now()}-${entries.length}`, at: Date.now(), title, why }, ...entries].slice(0, 30);
  try { sessionStorage.setItem(KEY, JSON.stringify(entries)); } catch { /* ignore */ }
  listeners.forEach((l) => l());
}

type Ev = { type: string; action?: string; aoiId?: string; cardId?: string; kind?: string; reason?: string; applied?: boolean; ids?: string[]; inputs?: Record<string, unknown>; closeReason?: string; falseTrigger?: boolean; detail?: string; demo?: boolean };

export function startAdaptationLog() {
  if (started || typeof window === "undefined") return;
  started = true;
  try { entries = JSON.parse(sessionStorage.getItem(KEY) ?? "[]"); } catch { entries = []; }
  subscribeEvents((e: Ev) => {
    if (e.type === "gate" && e.action === "reveal" && e.cardId && e.inputs) lastGate.set(e.cardId, e.inputs);
    else if (e.type === "ui" && e.action === "expand" && e.aoiId) {
      const g = lastGate.get(e.aoiId) ?? {};
      const why = [
        `You looked at it for ${sec(g.fixationMs)} without a break (${sec(g.cumulativeMs)} in total).`,
        g.strategy && g.strategy !== "unknown" ? `Your eyes were scanning products in order (${g.strategy} search).` : "One long, steady look — a strong sign of interest.",
        g.deltaMin != null ? `Predicted to save about ${Number(g.deltaMin).toFixed(1)} s compared with opening the product page.` : "",
        "Checks passed: steady gaze, good tracking, not near checkout, no other card open.",
      ].filter(Boolean);
      push(`Opened details on ${name(e.aoiId)}`, why);
    } else if (e.type === "ui" && (e.action === "revert" || e.action === "collapse") && e.closeReason && e.closeReason !== "manual") {
      push(`Closed details on ${name(e.aoiId)}`, [e.closeReason === "glance_away" ? "You looked away from it." : e.closeReason === "user_dismiss" ? "You closed it — it won't reopen on its own for a while." : "It had been open a while."]);
    } else if (e.type === "assist" && e.applied) {
      const ids = (e.ids ?? []).map(name).join(" and ");
      const map: Record<string, [string, string[]]> = {
        compare: [`Suggested comparing ${ids}`, [e.reason === "comparison" ? "Your eyes went back and forth between them several times." : "You kept returning to the same few products without choosing."]],
        reassure: ["Showed what you're getting at checkout", [e.reason === "idle" ? "The cart sat idle for a while." : "You looked at the total / checkout button without continuing."]],
        resume: ["Recapped what you were looking at", [e.reason === "tab_return" ? "You came back after switching tabs." : "You looked away from the screen and came back."]],
        price_hint: [`Explained the price of ${name(e.aoiId)}`, ["You looked at the price for a while."]],
        reading: [`Enlarged the details text for ${name(e.aoiId)}`, ["You were reading the small details text for a while."]],
        filter: ["Suggested a filter", [e.detail ?? "Your eyes kept scanning the filters without choosing one."]],
        inspect: [`Opened a 3D view of ${name(e.aoiId)}`, ["You looked at it in your cart for a while: specs and price history to settle it before checkout."]],
        reorder: ["Put products like the ones you looked at first", [e.detail ?? "Based on how long you looked at each product. You can switch back to the default order."]],
      };
      const m = map[e.kind ?? ""];
      if (m) push(m[0], m[1]);
    }
  });
}

const NONE: Adaptation[] = [];
export function useAdaptations() {
  return useSyncExternalStore(
    (l) => { startAdaptationLog(); listeners.add(l); return () => listeners.delete(l); },
    () => entries,
    () => NONE,
  );
}
