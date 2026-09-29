// Deterministic replay of a recorded session through the engine (no DOM, no webcam).
// recording = { mode, layout, ctaRects?, samples:[{t,x,y,rawX?,rawY?,hit}], ui:[{t,type,...}], pointer:[{t,x,y}] }
import { createEngine } from "./engine.js";
import { createAdaptiveStore } from "./adaptiveStore.js";

export function replay(recording, { config, mode } = {}) {
  const events = [];
  const adaptive = createAdaptiveStore();
  const emit = (type, payload, t) => events.push({ type, t, ...payload });
  const engine = createEngine({ emit, adaptive, mode: mode ?? recording.mode ?? "adaptive", ...(config ? { config } : {}) });
  engine.setLayout(recording.layout);
  if (recording.ctaRects) engine.setCTARects(recording.ctaRects);
  const timeline = [
    ...recording.samples.map((s) => ({ k: 0, t: s.t, s })),
    ...(recording.ui || []).map((u) => ({ k: 1, t: u.t, u })),
    ...(recording.pointer || []).map((p) => ({ k: 2, t: p.t, p })),
  ].sort((a, b) => a.t - b.t || a.k - b.k);
  let last = 0;
  for (const item of timeline) {
    last = item.t;
    if (item.k === 0) engine.onSample(item.s);
    else if (item.k === 1) engine.onUIEvent(item.u);
    else engine.onPointer(item.p);
  }
  engine.dispose(last);
  return { events, snapshot: engine.snapshot(), adaptive };
}

/** Browser-side recorder: call push(sample, hit) from the pipeline to capture a session for offline tuning. */
export function createRecorder(layoutGetter) {
  const rec = { mode: "adaptive", layout: null, samples: [], ui: [], pointer: [] };
  return {
    sample: (s) => rec.samples.push(s),
    ui: (u) => rec.ui.push(u),
    pointer: (p) => rec.pointer.push(p),
    toJSON: () => ({ ...rec, layout: layoutGetter?.() ?? rec.layout }),
  };
}
