import { SCHEMA_VERSION } from "./contracts.js";

let ctx = {
  sessionId: null,
  participantId: null,
  studyMode: "adaptive", // 'adaptive' | 'static'
  demo: false,
  role: null, // "researcher" | "participant": researcher sessions are excluded from analysis by default
  catalogVersion: "1.0.0",
  epochBase: typeof performance !== "undefined" && performance.timeOrigin ? performance.timeOrigin : 0,
};
let sink = null;
const listeners = new Set();
let counter = 0;

export function setTelemetryContext(partial) {
  ctx = { ...ctx, ...partial };
}
export function getTelemetryContext() {
  return { ...ctx };
}
export function setTelemetrySink(fn) {
  sink = fn;
}
export function subscribeEvents(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

const clock = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

/** Accepts a complete event object ({type, t, ...}) — this is what the host app's track(event) forwards. */
export function emitEvent(event) {
  const { type, t, ...payload } = event;
  return track(type, payload, t);
}

/** The only way events enter the system. Stamps context on every event. */
export function track(type, payload = {}, t) {
  const tt = t ?? clock();
  const e = {
    ...payload,
    schema: SCHEMA_VERSION,
    id: `e${++counter}`,
    type,
    t: tt,
    epochMs: Math.round(ctx.epochBase + tt),
    sessionId: ctx.sessionId,
    participantId: ctx.participantId,
    studyMode: ctx.studyMode,
    demo: ctx.demo,
    catalogVersion: ctx.catalogVersion,
    ...(ctx.role ? { role: ctx.role } : {}),
  };
  try {
    sink?.(e);
  } finally {
    listeners.forEach((fn) => fn(e));
  }
  return e;
}

/** Demo sessions never reach a normal export unless explicitly requested. */
export function filterForExport(events, { includeDemo = false } = {}) {
  return includeDemo ? events : events.filter((e) => !e.demo);
}
