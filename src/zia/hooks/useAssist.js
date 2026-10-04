"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { assistStore } from "../lib/assistStore.js";
import { createHesitationTracker } from "../lib/hesitation.js";
import { subscribeEvents, track, getTelemetryContext } from "../lib/telemetry.js";
import { LOGIC_CONFIG } from "../lib/config.js";

/** The engine's current assist suggestion (null when none). */
export function useAssist() {
  return useSyncExternalStore(assistStore.subscribe, assistStore.get, () => null);
}

/**
 * Checkout hesitation → reassurance. Works from gaze (dwell on [data-aoi-type="cart-summary"|"checkout-cta"])
 * and, without a camera, from inactivity. Static arm: logged as a counterfactual, never shown.
 */
export function useHesitationAssist({ enabled = true, scope = "cart" } = {}) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    const tracker = createHesitationTracker(LOGIC_CONFIG.hesitation, performance.now());
    const off = subscribeEvents((e) => tracker.feed(e));
    const timer = setInterval(() => {
      const r = tracker.evaluate(performance.now());
      if (!r.trigger) return;
      const applied = getTelemetryContext().studyMode !== "static";
      track("assist", { kind: "reassure", reason: r.reason, scope, applied, gazeMs: r.gazeMs, idleMs: r.idleMs });
      if (applied) setShown(true);
    }, 500);
    return () => { off(); clearInterval(timer); };
  }, [enabled, scope]);
  return [shown, () => setShown(false)];
}
