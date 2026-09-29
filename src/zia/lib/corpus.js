// Corpus packaging for analysis and Semester-2 ML: export, validation, summary, and labelled gate rows.
import { validateEvent, SCHEMA_VERSION } from "./contracts.js";
import { filterForExport } from "./telemetry.js";

export function packageCorpus(events, { includeDemo = false, participantId = null } = {}) {
  const rows = filterForExport(events, { includeDemo }).filter((e) => !participantId || e.participantId === participantId);
  const invalid = [];
  const byType = {};
  for (const e of rows) {
    byType[e.type] = (byType[e.type] || 0) + 1;
    const v = validateEvent(e);
    if (!v.ok) invalid.push({ id: e.id, errors: v.errors });
  }
  return { schema: SCHEMA_VERSION, exportedAt: new Date().toISOString(), meta: { eventCount: rows.length, byType, invalidCount: invalid.length, includeDemo }, invalid, events: rows };
}
export const toNDJSON = (events) => events.map((e) => JSON.stringify(e)).join("\n");

const isClose = (e) => e.type === "ui" && (e.action === "collapse" || e.action === "revert");

export function summarize(events) {
  const gates = events.filter((e) => e.type === "gate");
  const reveals = events.filter((e) => e.type === "ui" && e.action === "expand").length;
  const closes = events.filter(isClose);
  const falseTriggers = closes.filter((m) => m.falseTrigger).length;
  const reasons = {};
  for (const g of gates) reasons[g.reason] = (reasons[g.reason] || 0) + 1;
  return {
    reveals, falseTriggers, falseTriggerRate: reveals ? falseTriggers / reveals : 0,
    dismissals: closes.filter((m) => m.closeReason === "user_dismiss").length,
    gateReasons: reasons,
    wouldHaveRevealed: gates.filter((g) => g.wouldReveal).length, // static-arm counterfactual
  };
}

/** One row per gate decision with a label = was the reveal it caused reversed quickly (false trigger)? */
export function labelGateDecisions(events) {
  const closes = events.filter(isClose);
  return events.filter((e) => e.type === "gate" && e.action === "reveal").map((g) => {
    const c = closes.find((m) => m.aoiId === g.cardId && m.t >= g.t);
    return { t: g.t, cardId: g.cardId, ...g.inputs, label: c ? (c.falseTrigger ? "false_trigger" : c.closeReason === "user_dismiss" ? "dismissed" : "accepted") : "unknown" };
  });
}
