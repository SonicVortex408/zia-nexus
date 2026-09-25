// JSON schema / taxonomy for telemetry. TODO(core): add runtime validation (zod) + taxonomy rules.

export type IntentState = "focus" | "struggle" | "abandon" | "idle";
export type SearchPattern = "serial" | "foraging" | "recall" | "unknown";

export interface GazeEvent {
  type: "gaze";
  t: number; // ms, performance.now()
  x: number;
  y: number;
  raw?: { x: number; y: number };
  aoiId?: string | null;
  aoiType?: string | null;
}

export interface IntentEvent {
  type: "intent";
  t: number;
  aoiId: string;
  state: IntentState;
  pattern: SearchPattern;
  dwellMs: number;
}

export interface UIAction {
  type: "ui";
  t: number;
  action: "expand" | "collapse" | "reorder" | "highlight" | "revert";
  aoiId: string;
  reason: string; // shown to the user: "because you looked here"
}

export type TelemetryEvent = GazeEvent | IntentEvent | UIAction;

export function validateEvent(e: unknown): e is TelemetryEvent {
  // TODO(core): replace with schema validation
  return typeof e === "object" && e !== null && "type" in e && "t" in e;
}
