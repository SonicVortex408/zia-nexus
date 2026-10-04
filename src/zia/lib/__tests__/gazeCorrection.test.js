import { describe, it, expect } from "vitest";
import { fitCorrection, applyCorrection, createDriftCorrector, createFixationStabilizer, IDENTITY } from "../gazeCorrection.js";
import { GAZE_CONFIG } from "../config.js";

const W = 1400, H = 900;
const targets = [[50, 50], [20, 20], [80, 20], [20, 80], [80, 80]].map(([a, b]) => ({ tx: (a / 100) * W, ty: (b / 100) * H }));

describe("validation-fitted correction", () => {
  it("recovers WebGazer-style compression toward centre plus a left offset", () => {
    // predicted = centre + 0.7·(target − centre) − 90 px in x; y compressed 0.8 + 30 px down
    const pts = targets.map(({ tx, ty }) => ({ tx, ty, px: W / 2 + 0.7 * (tx - W / 2) - 90, py: H / 2 + 0.8 * (ty - H / 2) + 30 }));
    const c = fitCorrection(pts, GAZE_CONFIG.correction);
    for (const p of pts) {
      const q = applyCorrection(c, p.px, p.py);
      expect(Math.abs(q.x - p.tx)).toBeLessThan(1);
      expect(Math.abs(q.y - p.ty)).toBeLessThan(1);
    }
  });
  it("falls back to offset-only when the slope is implausible, identity with too few points", () => {
    const pts = targets.map(({ tx, ty }) => ({ tx, ty, px: W / 2 + 0.2 * (tx - W / 2) + 40, py: ty - 25 }));
    const c = fitCorrection(pts, GAZE_CONFIG.correction);
    expect(c.ax).toBe(1);
    expect(c.ay).toBeCloseTo(1, 6);
    expect(c.by).toBeCloseTo(25, 6);
    expect(fitCorrection(pts.slice(0, 2))).toEqual({ ...IDENTITY });
  });
});

describe("click drift correction", () => {
  it("converges toward the click offset and ignores clicks far from the gaze", () => {
    const d = createDriftCorrector(GAZE_CONFIG.drift);
    for (let i = 0; i < 12; i++) {
      const g = d.apply(500, 400); // true gaze is at (560, 380): a constant (−60, +20) drift
      d.noteClick({ x: 560, y: 380 }, g);
    }
    const g = d.apply(500, 400);
    expect(Math.abs(g.x - 560)).toBeLessThan(3);
    expect(Math.abs(g.y - 380)).toBeLessThan(3);
    expect(d.noteClick({ x: 1300, y: 50 }, { x: 500, y: 400 })).toBe(false);
  });
});

describe("fixation stabilizer", () => {
  const F = GAZE_CONFIG.fixation;
  it("holds steady under ±40 px jitter while fixating, then follows a real 400 px move", () => {
    const st = createFixationStabilizer(F);
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 80;
    const out = [];
    for (let t = 0; t < 1500; t += 33) out.push(st.step({ x: 600 + rnd(), y: 400 + rnd(), t }));
    const late = out.slice(15);
    const xs = late.map((o) => o.x), ys = late.map((o) => o.y);
    expect(late.every((o) => o.fixating)).toBe(true);
    expect(Math.max(...xs) - Math.min(...xs)).toBeLessThan(20); // raw jitter spans ~80 px
    expect(Math.max(...ys) - Math.min(...ys)).toBeLessThan(20);
    let moved;
    for (let t = 1500; t < 2100; t += 33) moved = st.step({ x: 1000 + rnd() / 4, y: 400 + rnd() / 4, t });
    expect(moved.x).toBeGreaterThan(950);
  });
  it("one stray sample does not break a fixation", () => {
    const st = createFixationStabilizer(F);
    for (let t = 0; t < 600; t += 33) st.step({ x: 300, y: 300, t });
    const blip = st.step({ x: 700, y: 300, t: 610 });
    expect(blip).toMatchObject({ x: 300, fixating: true });
    expect(st.step({ x: 302, y: 300, t: 643 }).x).toBeLessThan(310);
  });
});
