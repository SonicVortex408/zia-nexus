"use client";
import { useSyncExternalStore } from "react";
import { adaptiveStore } from "../lib/adaptiveStore.js";

/** 'default' | 'expanded'. Key = the same id as the card's data-aoi-id. Only this card re-renders when it flips. */
export function useAdaptiveState(aoiId) {
  return useSyncExternalStore(
    (cb) => adaptiveStore.subscribe(aoiId, cb),
    () => adaptiveStore.get(aoiId),
    () => "default"
  );
}

/**
 * Why the engine expanded this card: { source:'gaze', intent, strategy, fixationMs, cumulativeMs } or null
 * (null when collapsed or opened by the user). Drives the "because you looked here" cue.
 */
export function useAdaptiveReason(aoiId) {
  return useSyncExternalStore(
    (cb) => adaptiveStore.subscribe(aoiId, cb),
    () => adaptiveStore.getMeta(aoiId),
    () => null
  );
}
