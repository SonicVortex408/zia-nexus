import type { TelemetryEvent } from "../events/schema";

const KEY = "nexus.telemetry.v1";

/** TODO(core): batch writing on interval, quota handling, error recovery. */
export function appendBatch(events: TelemetryEvent[]) {
  if (typeof window === "undefined" || events.length === 0) return;
  const prev = loadAll();
  localStorage.setItem(KEY, JSON.stringify(prev.concat(events)));
}

export function loadAll(): TelemetryEvent[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
}

export function exportJson(): string {
  return JSON.stringify(loadAll(), null, 2);
}

export function clearAll() {
  localStorage.removeItem(KEY);
}
