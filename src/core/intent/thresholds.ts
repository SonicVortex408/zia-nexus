import type { IntentState, SearchPattern } from "../events/schema";

export interface IntentInput {
  dwellMs: number;
  revisits: number;
  pattern: SearchPattern;
  absentMs?: number;
}

/** Hardcoded + dynamic thresholds for Focus / Struggle / Abandon. TODO(core): real rules. */
// LOGIC-SEAM: Intent states — replace the placeholder rules below.
export function evaluateIntent(input: IntentInput): IntentState {
  if ((input.absentMs ?? 0) >= 900) return "abandon";
  if (input.dwellMs >= 1200 && input.revisits >= 3) return "struggle";
  if (input.pattern === "foraging" && input.revisits >= 4) return "struggle";
  if (input.dwellMs >= 350) return "focus";
  return "idle";
}
