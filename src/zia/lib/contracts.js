// Single source of truth for event shapes. Everything that reaches storage goes through track().
export const SCHEMA_VERSION = "1.0.0";

export const EVENT_TYPES = Object.freeze({
  SESSION: "session", // { action: 'start'|'end'|'consent'|'mode_assigned' ... }
  CALIBRATION: "calibration", // { accepted, meanErrorPx, attempt, forced? }
  GAZE: "gaze", // { x, y, raw:{x,y}, aoiType, aoiId }   (host GazeEvent)
  AOI_VISIT: "aoi_visit", // { aoiType, aoiId, start, end, dwellMs }
  DWELL: "dwell", // { kind:'confirmed'|'end', aoiType, aoiId, dwellMs }
  STRATEGY: "strategy", // { label, scores, confidence }
  INTENT: "intent", // { aoiId, state, pattern, dwellMs, prev?, evidence? }   (host IntentEvent)
  GATE: "gate", // { cardId, action, reason, passed, inputs, thresholds }
  MORPH: "morph", // GSAP timing only: { cardId, phase:'start'|'complete'|'reverse' }
  UI: "ui", // { action, aoiId, reason, ... }  (host UIAction: expand/collapse/revert are emitted by the engine)
  ASSIST: "assist", // { kind:'compare'|'reassure', ids?, reason, applied }  decision-support suggestion (applied=false in static arm)
  QUALITY: "quality", // { state:'ok'|'poor'|'lost', prev, reasons[], metrics }  live tracking quality (lib/quality)
});

const REQUIRED = {
  session: ["action"],
  calibration: ["accepted"],
  gaze: ["x", "y"],
  aoi_visit: ["aoiId", "start", "end"],
  dwell: ["kind", "aoiId", "dwellMs"],
  strategy: ["label", "scores"],
  intent: ["state", "aoiId", "pattern", "dwellMs"],
  gate: ["cardId", "action", "reason"],
  morph: ["cardId", "phase"],
  ui: ["action", "aoiId", "reason"],
  quality: ["state"],
  assist: ["kind", "reason"],
};

export function validateEvent(e) {
  const errors = [];
  if (!e || typeof e !== "object") return { ok: false, errors: ["not an object"] };
  for (const k of ["schema", "id", "type", "t", "epochMs", "studyMode", "demo", "catalogVersion"])
    if (e[k] === undefined) errors.push(`missing ${k}`);
  const req = REQUIRED[e.type];
  if (!req) errors.push(`unknown type ${e.type}`);
  else for (const k of req) if (e[k] === undefined) errors.push(`${e.type}: missing ${k}`);
  return { ok: errors.length === 0, errors };
}
