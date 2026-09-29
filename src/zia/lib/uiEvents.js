// Components call trackUI(); it logs the event AND informs the engine (stage / activity).
import { track } from "./telemetry.js";
const listeners = new Set();
export const uiBus = {
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
};
export function trackUI(action, payload = {}) {
  const t = typeof performance !== "undefined" ? performance.now() : Date.now();
  const e = track("ui", { ...payload, action, aoiId: payload.aoiId ?? payload.cardId ?? "page", reason: payload.reason ?? "user_action" }, t);
  listeners.forEach((fn) => fn({ type: action, t, ...payload }));
  return e;
}
