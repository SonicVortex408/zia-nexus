import type { IntentState, SearchPattern } from "../events/schema";

export interface IntentInput {
  dwellMs: number;
  revisits: number;
  pattern: SearchPattern;
}

/** Hardcoded + dynamic thresholds for Focus / Struggle / Abandon. TODO(core): real rules. */
export function evaluateIntent(input: IntentInput): IntentState {
  if (input.dwellMs >= 1200 && input.revisits >= 3) return "struggle";
  if (input.dwellMs >= 350) return "focus";
  return "idle";
}
