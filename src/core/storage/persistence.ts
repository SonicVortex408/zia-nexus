import type { TelemetryEvent } from "../events/schema";

const KEY = "nexus.telemetry.v1";
const MAX_STORED_EVENTS = 10000;

/** TODO(core): batch writing on interval, quota handling, error recovery. */
// LOGIC-SEAM: Event queue — batch writer / quota handling plugs in here.
export function appendBatch(events: TelemetryEvent[]) {
  if (typeof window === "undefined" || events.length === 0) return;
  const prev = loadAll();
  try {
    localStorage.setItem(KEY, JSON.stringify(prev.concat(events).slice(-MAX_STORED_EVENTS)));
  } catch {
    localStorage.setItem(KEY, JSON.stringify(events.slice(-1000)));
  }
}

export function loadAll(): TelemetryEvent[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((event): event is TelemetryEvent => typeof event === "object" && event !== null && "type" in event && "t" in event);
  } catch {
    return [];
  }
}

export function exportJson(): string {
  return JSON.stringify(loadAll(), null, 2);
}

export function clearAll() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(KEY);
}
