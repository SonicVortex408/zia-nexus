/** Thin shim: the real per-card adaptive state lives in src/zia (engine → adaptiveStore). Key = card data-aoi-id. */
// LOGIC-SEAM: Intent states — WIRED to src/zia/hooks/useAdaptiveState.js (static mode never expands).
export { useAdaptiveState, useAdaptiveReason } from "@/zia/hooks/useAdaptiveState.js";
export type AdaptiveState = "default" | "expanded";
export interface AdaptiveReason { source: "gaze"; intent: string; strategy: string; fixationMs: number; cumulativeMs: number }
