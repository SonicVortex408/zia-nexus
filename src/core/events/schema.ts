/** Re-exports the single shared contract (src/lib/telemetry.types.ts). */
export type { IntentState, SearchPattern, GazeEvent, IntentEvent, UIAction, UIActionName, TelemetryEvent, TelemetryEnvelope } from "@/lib/telemetry.types";
export { telemetryEventSchema, validateEvent } from "@/lib/telemetry.types";
