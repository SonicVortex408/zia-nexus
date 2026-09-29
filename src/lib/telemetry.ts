/**
 * Telemetry seam. Contract: src/lib/telemetry.types.ts.
 * track() stamps every event with catalogVersion, studyMode and demo, then forwards it to the ZIA event queue
 * (src/zia → batched localStorage). Events sent before the runtime starts (i.e. before consent) are not stored.
 */
export type { GazeEvent, IntentEvent, UIAction, TelemetryEvent } from "./telemetry.types";
import { CATALOG_VERSION } from "@/data/catalog";
import { emitEvent, setTelemetryContext as setZiaContext } from "@/zia/lib/telemetry.js";
import { validateEvent } from "./telemetry.types";
import type { StudyMode, TelemetryEvent } from "./telemetry.types";

const ctx: { studyMode: StudyMode; demo: boolean } = { studyMode: "adaptive", demo: false };
setZiaContext({ catalogVersion: CATALOG_VERSION });

/** Set by StudyModeProvider / GazeProvider so every event carries the session context. */
export function setTelemetryContext(patch: Partial<typeof ctx> & { participantId?: string | null }) {
  const { participantId, ...rest } = patch;
  Object.assign(ctx, rest);
  setZiaContext({ ...rest, ...(participantId !== undefined ? { participantId } : {}) });
}

export function stamp<T extends TelemetryEvent>(event: T): T {
  return { ...event, catalogVersion: CATALOG_VERSION, studyMode: ctx.studyMode, demo: ctx.demo };
}

export function track(event: TelemetryEvent): void {
  const stamped = stamp(event);
  if ((import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV && !validateEvent(stamped)) {
    console.warn("[telemetry] event does not match src/lib/telemetry.types.ts", stamped);
  }
  // LOGIC-SEAM: Event queue — WIRED. Forwarded to src/zia/lib/eventQueue.js (batched, quota-safe localStorage).
  emitEvent(stamped);
}

/** Export filter: demo sessions are excluded unless explicitly requested, and always labelled. */
export function filterForExport<E extends { demo?: boolean }>(events: E[], includeDemo = false) {
  return events.filter((e) => includeDemo || !e.demo).map((e) => ({ ...e, demo: Boolean(e.demo) }));
}
