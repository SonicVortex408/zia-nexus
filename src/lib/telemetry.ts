/**
 * Telemetry seam. Contract: src/lib/telemetry.types.ts.
 * track() stamps every event with catalogVersion, studyMode and demo, then hands it on.
 */
export type { GazeEvent, IntentEvent, UIAction, TelemetryEvent } from "./telemetry.types";
import { CATALOG_VERSION } from "@/data/catalog";
import type { StudyMode, TelemetryEvent } from "./telemetry.types";

const ctx: { studyMode: StudyMode; demo: boolean } = { studyMode: "adaptive", demo: false };

/** Set by StudyModeProvider / GazeProvider so every event carries the session context. */
export function setTelemetryContext(patch: Partial<typeof ctx>) {
  Object.assign(ctx, patch);
}

export function stamp<T extends TelemetryEvent>(event: T): T {
  return { ...event, catalogVersion: CATALOG_VERSION, studyMode: ctx.studyMode, demo: ctx.demo };
}

export function track(event: TelemetryEvent): void {
  const stamped = stamp(event);
  // LOGIC-SEAM: Event queue — forward `stamped` to broker.publish() / persistence.append(). Currently a no-op.
  void stamped;
}

/** Export filter: demo sessions are excluded unless explicitly requested, and always labelled. */
export function filterForExport<E extends { demo?: boolean }>(events: E[], includeDemo = false) {
  return events.filter((e) => includeDemo || !e.demo).map((e) => ({ ...e, demo: Boolean(e.demo) }));
}
