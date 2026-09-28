/** 300–400ms dwell classifier to avoid the Midas Touch problem. TODO(core): tune + state transitions. */
// LOGIC-SEAM: Dwell classifier — tuned dwell thresholds and state transitions plug in here.
export const DWELL_MIN_MS = 300;
export const DWELL_MAX_MS = 400;

export function createDwellClassifier(thresholdMs = 350) {
  const threshold = Math.min(DWELL_MAX_MS, Math.max(DWELL_MIN_MS, thresholdMs));
  let current: string | null = null;
  let since = 0;
  let emitted = false;
  return {
    update(aoiId: string | null, t: number): { aoiId: string; dwellMs: number } | null {
      if (aoiId !== current) {
        current = aoiId;
        since = t;
        emitted = false;
        return null;
      }
      if (current && !emitted && t - since >= threshold) {
        emitted = true;
        return { aoiId: current, dwellMs: t - since };
      }
      return null;
    },
    reset() { current = null; since = 0; emitted = false; },
  };
}
