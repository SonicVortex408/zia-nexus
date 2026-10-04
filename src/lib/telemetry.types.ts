/**
 * Shared telemetry contract for the frontend and the logic layer.
 * See docs/telemetry-contract.md.
 *
 * The three core events (GazeEvent, IntentEvent, UIAction) are unchanged in meaning.
 * Additions (all additive, nothing removed):
 *   • IntentState gains "unknown" (tracking too poor to say anything — never treated as abandon)
 *   • UIActionName gains the storefront interaction vocabulary used for buying-stage tracking
 *   • extension events used by the ZIA engine for analysis: session, calibration, aoi_visit, dwell, strategy, gate, morph
 *   • optional envelope fields stamped by the runtime: id, schema, epochMs, sessionId, participantId
 *   • quality: live tracking quality (ok | poor | lost) with reasons — failure modes, never intent
 *   • assist: decision-support suggestions (compare / reassure), applied=false in the static arm
 *   • UIActionName gains compare_add, compare_open, assist_accept, assist_dismiss
 *   • UIActionName gains inspect_open / inspect_close (cart 3D inspector)
 *   • UIActionName gains sus_submit so the survey score is in the corpus for the arm comparison
 */
import { z } from "zod";
export { CATALOG_VERSION } from "@/data/catalog";

export type StudyMode = "adaptive" | "static";
export type IntentState = "focus" | "struggle" | "abandon" | "idle" | "unknown";
export type SearchPattern = "serial" | "foraging" | "recall" | "unknown";

/** Stamped on every event by track(). */
export interface TelemetryEnvelope {
  catalogVersion?: string;
  studyMode?: StudyMode;
  demo?: boolean;
  id?: string;
  schema?: string;
  epochMs?: number;
  sessionId?: string | null;
  participantId?: string | null;
  /** "researcher" sessions are excluded from the arm analysis unless asked for */
  role?: "researcher" | "participant";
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
  prev?: IntentState;
  evidence?: Record<string, unknown>;
}

export const UI_ACTIONS = [
  "expand", "collapse", "reorder", "highlight", "revert", "search_submit", "search_suggestion_click",
  "details_open", "details_dismiss", "filter_change", "sort_change", "category_click", "product_view",
  "add_to_cart", "wishlist_add", "cart_open", "checkout_start", "checkout_step", "task_start", "task_complete", "sus_submit",
  "compare_add", "compare_open", "assist_accept", "assist_dismiss", "inspect_open", "inspect_close",
] as const;
export type UIActionName = (typeof UI_ACTIONS)[number];

export interface UIAction extends TelemetryEnvelope {
  type: "ui";
  t: number;
  action: UIActionName;
  aoiId: string;
  reason: string;
  query?: string;
  resultCount?: number;
  productId?: string;
  closeReason?: string;
  falseTrigger?: boolean;
  openMs?: number;
}

export interface SessionEvent extends TelemetryEnvelope { type: "session"; t: number; action: string }
export interface CalibrationEvent extends TelemetryEnvelope { type: "calibration"; t: number; accepted: boolean; meanErrorPx?: number | null; attempt?: number; forced?: boolean }
export interface AoiVisitEvent extends TelemetryEnvelope { type: "aoi_visit"; t: number; aoiType: string; aoiId: string; start: number; end: number; dwellMs: number }
export interface DwellEvent extends TelemetryEnvelope { type: "dwell"; t: number; kind: "confirmed" | "end"; aoiType: string; aoiId: string; dwellMs: number }
export interface StrategyEvent extends TelemetryEnvelope { type: "strategy"; t: number; label: SearchPattern; scores: Record<string, number>; confidence: number; held?: boolean }
export interface GateEvent extends TelemetryEnvelope {
  type: "gate"; t: number; cardId: string; action: "reveal" | "none"; reason: string;
  passed?: Record<string, boolean>; wouldReveal?: boolean; inputs?: Record<string, unknown>; thresholds?: Record<string, unknown>;
}
export interface MorphEvent extends TelemetryEnvelope { type: "morph"; t: number; cardId: string; phase: "start" | "complete" | "reverse" }
export interface AssistEvent extends TelemetryEnvelope {
  type: "assist"; t: number; kind: "compare" | "reassure" | "resume" | "price_hint" | "reading" | "filter" | "reorder" | "inspect"; reason: string; applied?: boolean; ids?: string[]; scope?: string;
}
export type TrackingQuality = "ok" | "poor" | "lost";
export interface QualityEvent extends TelemetryEnvelope {
  type: "quality"; t: number; state: TrackingQuality; prev?: TrackingQuality; reasons?: string[];
  metrics?: { rateHz?: number; jitterPx?: number; offscreen?: number; luma?: number | null; n?: number };
}

export type TelemetryEvent =
  | GazeEvent | IntentEvent | UIAction
  | SessionEvent | CalibrationEvent | AoiVisitEvent | DwellEvent | StrategyEvent | GateEvent | MorphEvent | QualityEvent | AssistEvent;

const envelope = {
  catalogVersion: z.string().optional(),
  studyMode: z.enum(["adaptive", "static"]).optional(),
  demo: z.boolean().optional(),
  id: z.string().optional(),
  schema: z.string().optional(),
  epochMs: z.number().finite().optional(),
  sessionId: z.string().nullable().optional(),
  role: z.enum(["researcher", "participant"]).optional(),
  participantId: z.string().nullable().optional(),
};
const t = z.number().finite().nonnegative();
const pattern = z.enum(["serial", "foraging", "recall", "unknown"]);
const quality = z.enum(["ok", "poor", "lost"]);

export const telemetryEventSchema = z.discriminatedUnion("type", [
  z.object({ ...envelope, type: z.literal("gaze"), t, x: z.number().finite(), y: z.number().finite(), raw: z.object({ x: z.number().finite(), y: z.number().finite() }).optional(), aoiId: z.string().nullable().optional(), aoiType: z.string().nullable().optional() }),
  z.object({ ...envelope, type: z.literal("intent"), t, aoiId: z.string().min(1), state: z.enum(["focus", "struggle", "abandon", "idle", "unknown"]), pattern, dwellMs: z.number().finite().nonnegative(), prev: z.enum(["focus", "struggle", "abandon", "idle", "unknown"]).optional(), evidence: z.record(z.string(), z.unknown()).optional() }),
  z.object({ ...envelope, type: z.literal("ui"), t, action: z.enum(UI_ACTIONS), aoiId: z.string().min(1), reason: z.string().min(1).max(240), query: z.string().max(200).optional(), resultCount: z.number().int().nonnegative().optional(), productId: z.string().optional(), closeReason: z.string().optional(), falseTrigger: z.boolean().optional(), openMs: z.number().finite().nonnegative().optional() }),
  z.object({ ...envelope, type: z.literal("session"), t, action: z.string().min(1) }),
  z.object({ ...envelope, type: z.literal("calibration"), t, accepted: z.boolean(), meanErrorPx: z.number().finite().nullable().optional(), attempt: z.number().int().nonnegative().optional(), forced: z.boolean().optional() }),
  z.object({ ...envelope, type: z.literal("aoi_visit"), t, aoiType: z.string(), aoiId: z.string().min(1), start: t, end: t, dwellMs: z.number().finite().nonnegative() }),
  z.object({ ...envelope, type: z.literal("dwell"), t, kind: z.enum(["confirmed", "end"]), aoiType: z.string(), aoiId: z.string().min(1), dwellMs: z.number().finite().nonnegative() }),
  z.object({ ...envelope, type: z.literal("strategy"), t, label: pattern, scores: z.record(z.string(), z.number()), confidence: z.number().finite(), held: z.boolean().optional() }),
  z.object({ ...envelope, type: z.literal("gate"), t, cardId: z.string().min(1), action: z.enum(["reveal", "none"]), reason: z.string().min(1), passed: z.record(z.string(), z.boolean()).optional(), wouldReveal: z.boolean().optional(), inputs: z.record(z.string(), z.unknown()).optional(), thresholds: z.record(z.string(), z.unknown()).optional() }),
  z.object({ ...envelope, type: z.literal("morph"), t, cardId: z.string().min(1), phase: z.enum(["start", "complete", "reverse"]) }),
  z.object({ ...envelope, type: z.literal("assist"), t, kind: z.enum(["compare", "reassure", "resume", "price_hint", "reading", "filter", "reorder", "inspect"]), reason: z.string().min(1), applied: z.boolean().optional(), ids: z.array(z.string()).optional(), scope: z.string().optional() }),
  z.object({ ...envelope, type: z.literal("quality"), t, state: quality, prev: quality.optional(), reasons: z.array(z.string()).optional(), metrics: z.record(z.string(), z.number().nullable()).optional() }),
]);

export function validateEvent(e: unknown): e is TelemetryEvent {
  return telemetryEventSchema.safeParse(e).success;
}
