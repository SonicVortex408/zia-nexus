/**
 * Shared telemetry contract for the frontend and the logic layer.
 * See docs/telemetry-contract.md.
 */
import { z } from "zod";
export { CATALOG_VERSION } from "@/data/catalog";

export type StudyMode = "adaptive" | "static";
export type IntentState = "focus" | "struggle" | "abandon" | "idle";
export type SearchPattern = "serial" | "foraging" | "recall" | "unknown";

/** Stamped on every event by track(). */
export interface TelemetryEnvelope {
  catalogVersion?: string;
  studyMode?: StudyMode;
  demo?: boolean;
}

export interface GazeEvent extends TelemetryEnvelope {
  type: "gaze";
  t: number;
  x: number;
  y: number;
  raw?: { x: number; y: number };
  aoiId?: string | null;
  aoiType?: string | null;
}

export interface IntentEvent extends TelemetryEnvelope {
  type: "intent";
  t: number;
  aoiId: string;
  state: IntentState;
  pattern: SearchPattern;
  dwellMs: number;
}

export type UIActionName = "expand" | "collapse" | "reorder" | "highlight" | "revert" | "search_submit" | "search_suggestion_click";

export interface UIAction extends TelemetryEnvelope {
  type: "ui";
  t: number;
  action: UIActionName;
  aoiId: string;
  reason: string;
  query?: string;
  resultCount?: number;
  productId?: string;
}

export type TelemetryEvent = GazeEvent | IntentEvent | UIAction;

const envelope = {
  catalogVersion: z.string().optional(),
  studyMode: z.enum(["adaptive", "static"]).optional(),
  demo: z.boolean().optional(),
};
const t = z.number().finite().nonnegative();

export const telemetryEventSchema = z.discriminatedUnion("type", [
  z.object({ ...envelope, type: z.literal("gaze"), t, x: z.number().finite(), y: z.number().finite(), raw: z.object({ x: z.number().finite(), y: z.number().finite() }).optional(), aoiId: z.string().nullable().optional(), aoiType: z.string().nullable().optional() }),
  z.object({ ...envelope, type: z.literal("intent"), t, aoiId: z.string().min(1), state: z.enum(["focus", "struggle", "abandon", "idle"]), pattern: z.enum(["serial", "foraging", "recall", "unknown"]), dwellMs: z.number().finite().nonnegative() }),
  z.object({ ...envelope, type: z.literal("ui"), t, action: z.enum(["expand", "collapse", "reorder", "highlight", "revert", "search_submit", "search_suggestion_click"]), aoiId: z.string().min(1), reason: z.string().min(1).max(240), query: z.string().max(200).optional(), resultCount: z.number().int().nonnegative().optional(), productId: z.string().optional() }),
]);

export function validateEvent(e: unknown): e is TelemetryEvent {
  return telemetryEventSchema.safeParse(e).success;
}
