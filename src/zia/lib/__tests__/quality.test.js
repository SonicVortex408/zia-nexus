import { describe, it, expect } from "vitest";
import { createQualityMonitor, meanLuma } from "../quality.js";
import { GAZE_CONFIG } from "../config.js";
import { createAdaptiveStore } from "../adaptiveStore.js";
import { createEngine } from "../engine.js";
import { computeLayout } from "../layout.js";

const Q = GAZE_CONFIG.quality;
// steady 20 Hz stream from t0 to t1 with optional raw offset (jitter) and luminance
function stream(m, t0, t1, { jitter = 0, x = 400, y = 300, raw } = {}) {
  for (let t = t0; t < t1; t += 50) m.feed({ t, x, y, rawX: raw?.x ?? x + jitter, rawY: raw?.y ?? y, vw: 1280, vh: 800 });
}
const run = (m, t0, t1) => { let r; for (let t = t0; t <= t1; t += Q.evalEveryMs) r = m.evaluate(t); return r; };

describe("quality monitor", () => {
  it("stays ok on a clean 20 Hz stream", () => {
    const m = createQualityMonitor(Q);
    stream(m, 0, 6000);
    expect(run(m, 0, 6000).state).toBe("ok");
  });

  it("goes lost when samples stop (face out of view), only after the enter delay, and recovers with hysteresis", () => {
    const m = createQualityMonitor(Q);
    stream(m, 0, 3000);
    run(m, 0, 3000);
    // no samples from 3000 on
    expect(m.evaluate(3000 + Q.windowMs + 200).state).toBe("ok"); // problem seen, not yet persisted
    expect(run(m, 3000 + Q.windowMs + 200, 3000 + Q.windowMs + 200 + Q.enterMs).state).toBe("lost");
    const back = 3000 + Q.windowMs + 200 + Q.enterMs + 500;
    stream(m, back, back + 6000);
    let r = run(m, back + Q.windowMs, back + Q.windowMs + Q.recoverMs - Q.evalEveryMs);
    expect(r.state).toBe("lost"); // must be good for recoverMs first
    r = run(m, back + Q.windowMs + Q.recoverMs, back + Q.windowMs + Q.recoverMs + 500);
    expect(r.state).toBe("ok");
  });

  it("flags low light from frame luminance and jitter from raw-vs-smoothed spread", () => {
    const dark = createQualityMonitor(Q);
    stream(dark, 0, 5000);
    dark.setLuma(20);
    const r = run(dark, 0, 5000);
    expect(r.state).toBe("poor");
    expect(r.reasons).toContain("low_light");

    const shaky = createQualityMonitor(Q);
    stream(shaky, 0, 5000, { jitter: Q.maxJitterPx + 50 });
    const s = run(shaky, 0, 5000);
    expect(s.state).toBe("poor");
    expect(s.reasons).toContain("jitter");
  });

  it("flags mostly off-screen predictions", () => {
    const m = createQualityMonitor(Q);
    stream(m, 0, 5000, { raw: { x: -500, y: 300 } });
    expect(run(m, 0, 5000).reasons).toContain("offscreen");
  });

  it("meanLuma averages Rec.601 luminance", () => {
    expect(meanLuma(new Uint8ClampedArray([255, 255, 255, 255, 0, 0, 0, 255]))).toBeCloseTo(127.5, 1);
  });
});

describe("reveal transparency metadata", () => {
  it("adaptive store keeps why-meta only while expanded", () => {
    const s = createAdaptiveStore();
    s.set("a", "expanded", { source: "gaze", intent: "focus" });
    expect(s.getMeta("a")).toEqual({ source: "gaze", intent: "focus" });
    s.set("b", "expanded"); // opening b closes a
    expect(s.getMeta("a")).toBeNull();
    expect(s.getMeta("b")).toBeNull(); // no meta when not given (manual / host)
    s.set("b", "default");
    expect(s.openCardId()).toBeNull();
  });

  it("engine reveals carry intent, strategy and dwell for the 'because you looked here' cue", () => {
    const rects = Array.from({ length: 8 }, (_, i) => ({ id: `c${i}`, top: 100 + Math.floor(i / 4) * 300, left: 50 + (i % 4) * 250, width: 200, height: 250 }));
    const adaptive = createAdaptiveStore();
    const engine = createEngine({ emit: () => {}, adaptive, mode: "adaptive" });
    engine.setLayout(computeLayout(rects));
    const seq = [["c0", 0, 500], ["c1", 500, 1000], ["c2", 1000, 1500], ["c3", 1500, 6000]];
    for (const [id, a, b] of seq) for (let t = a; t < b; t += 50) engine.onSample({ t, x: 300, y: 300, hit: { aoiType: "product-card", aoiId: id } });
    expect(adaptive.openCardId()).toBe("c3");
    expect(adaptive.getMeta("c3")).toMatchObject({ source: "gaze", strategy: "serial" });
    expect(["focus", "struggle"]).toContain(adaptive.getMeta("c3").intent);
    expect(adaptive.getMeta("c3").fixationMs).toBeGreaterThan(0);
    engine.dispose(6000);
    expect(adaptive.getMeta("c3")).toBeNull();
  });
});

import { faceBox, headChange } from "../quality.js";
describe("head pose vs calibration", () => {
  const mesh = (cx, cy, size) => Array.from({ length: 20 }, (_, i) => [cx - size / 2 + (i % 5) * (size / 4), cy - size / 2 + Math.floor(i / 5) * (size / 3), 0]);
  it("flags a moved head as poor quality (head_moved), not a still one", () => {
    const base = faceBox(mesh(320, 240, 200));
    expect(headChange(base, faceBox(mesh(330, 245, 205))).shift).toBeLessThan(0.1);
    const m = createQualityMonitor(Q);
    for (let t = 0; t < 5000; t += 50) m.feed({ t, x: 400, y: 300, rawX: 400, rawY: 300, vw: 1280, vh: 800 });
    m.setHead(headChange(base, faceBox(mesh(420, 240, 200)))); // moved half a face width
    const r = run(m, 0, 5000);
    expect(r.state).toBe("poor");
    expect(r.reasons).toContain("head_moved");
    expect(faceBox([])).toBeNull();
  });
});
