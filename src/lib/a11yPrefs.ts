/** Accessibility preferences (same for researchers and participants), applied app-wide by <A11yPrefs/>. */
import { useSyncExternalStore } from "react";
import { track } from "@/zia/lib/telemetry.js";

export type Prefs = { largeText: boolean; largeTargets: boolean; adaptiveOff: boolean };
const KEY = "nexus.a11y.v1";
const storedMode = () => { try { return sessionStorage.getItem("zia:studyMode"); } catch { return null; } };
const DEFAULTS: Prefs = { largeText: false, largeTargets: false, adaptiveOff: false };
let prefs = DEFAULTS;
let loaded = false;
const listeners = new Set<() => void>();
function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try { prefs = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; } catch { prefs = DEFAULTS; }
}

export const a11yPrefs = {
  get: () => (load(), prefs),
  set(patch: Partial<Prefs>) {
    load();
    const prev = prefs;
    prefs = { ...prefs, ...patch };
    try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch { /* ignore */ }
    // turning adaptive help off is a protocol deviation the analysis must see (participant is set aside)
    if (prev.adaptiveOff !== prefs.adaptiveOff) track("session", { action: "adaptive_opt_out", on: prefs.adaptiveOff, assignedMode: storedMode() });
    listeners.forEach((l) => l());
  },
  subscribe(l: () => void) { listeners.add(l); return () => listeners.delete(l); },
};

export const useA11yPrefs = () => useSyncExternalStore(a11yPrefs.subscribe, a11yPrefs.get, () => DEFAULTS);
