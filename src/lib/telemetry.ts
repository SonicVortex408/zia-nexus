/**
 * Telemetry seam. Types mirror src/core/events/schema.ts.
 * TODO(core): forward events to the broker / persistence layer.
 */
export type { GazeEvent, IntentEvent, UIAction, TelemetryEvent } from "@/core/events/schema";
import type { TelemetryEvent } from "@/core/events/schema";

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function track(_event: TelemetryEvent): void {
  // no-op for now
}
