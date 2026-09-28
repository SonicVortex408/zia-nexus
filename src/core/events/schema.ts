import { z } from "zod";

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

export const telemetryEventSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("gaze"), t: z.number().finite().nonnegative(), x: z.number().finite(), y: z.number().finite(), raw: z.object({ x: z.number().finite(), y: z.number().finite() }).optional(), aoiId: z.string().nullable().optional(), aoiType: z.string().nullable().optional() }),
  z.object({ type: z.literal("intent"), t: z.number().finite().nonnegative(), aoiId: z.string().min(1), state: z.enum(["focus", "struggle", "abandon", "idle"]), pattern: z.enum(["serial", "foraging", "recall", "unknown"]), dwellMs: z.number().finite().nonnegative() }),
  z.object({ type: z.literal("ui"), t: z.number().finite().nonnegative(), action: z.enum(["expand", "collapse", "reorder", "highlight", "revert"]), aoiId: z.string().min(1), reason: z.string().min(1).max(240) }),
]);

export function validateEvent(e: unknown): e is TelemetryEvent {
  return telemetryEventSchema.safeParse(e).success;
}
