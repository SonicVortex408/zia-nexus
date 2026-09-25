/** 300–400ms dwell classifier to avoid the Midas Touch problem. TODO(core): tune + state transitions. */
export const DWELL_MIN_MS = 300;
export const DWELL_MAX_MS = 400;

export function createDwellClassifier(thresholdMs = 350) {
  let current: string | null = null;
  let since = 0;
  return {
    update(aoiId: string | null, t: number): { aoiId: string; dwellMs: number } | null {
      if (aoiId !== current) {
        current = aoiId;
        since = t;
        return null;
      }
      if (current && t - since >= thresholdMs) return { aoiId: current, dwellMs: t - since };
      return null;
    },
  };
}
