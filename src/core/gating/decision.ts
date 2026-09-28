import type { IntentEvent, UIAction } from "../events/schema";

/**
 * Decision gating + simulate-before-morph safety check.
 * TODO(core): compute layout interaction-cost delta before allowing a morph.
 * LOGIC-SEAM: Decision gate — real cost-delta simulation replaces simulateCostDelta().
 */
export function simulateCostDelta(_action: UIAction): number {
  return -1; // negative = cheaper for the user, allow
}

export function decide(intent: IntentEvent, adaptive: boolean): UIAction | null {
  if (!adaptive || intent.state !== "focus") return null;
  const action: UIAction = {
    type: "ui",
    t: intent.t,
    action: "expand",
    aoiId: intent.aoiId,
    reason: "Because you looked here",
  };
  return simulateCostDelta(action) < 0 ? action : null;
}
