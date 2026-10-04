// Accuracy + stability layer between WebGazer and the rest of the pipeline. Pure: timestamps are passed in.
//
//  1. fitCorrection   per-axis linear fit from the 5-dot validation (WebGazer predictions are typically
//                     offset AND compressed toward the screen centre; x' = a·x + b removes both).
//  2. driftCorrector  implicit recalibration: a click on a button/link is (almost always) where the eye is,
//                     so the gaze-vs-click error nudges a running offset. Never touches WebGazer's model.
//  3. fixationStabilizer  I-DT style: while samples stay within a dispersion radius the output is the
//                     fixation centroid (steady), a real move (outside the radius for saccadeMs) is followed.

export const IDENTITY = Object.freeze({ ax: 1, bx: 0, ay: 1, by: 0 });

/** Least-squares y = a·x + b; null if degenerate. */
function linfit(xs, ys) {
  const n = xs.length;
  if (n < 2) return null;
  const mx = xs.reduce((s, v) => s + v, 0) / n;
  const my = ys.reduce((s, v) => s + v, 0) / n;
  let sxx = 0, sxy = 0;
  for (let i = 0; i < n; i++) {
    sxx += (xs[i] - mx) ** 2;
    sxy += (xs[i] - mx) * (ys[i] - my);
  }
  if (sxx < 1e-6) return { a: 1, b: my - mx }; // all predictions on one coordinate: offset only
  const a = sxy / sxx;
  return { a, b: my - a * mx };
}

/**
 * points: [{ tx, ty, px, py }] target and mean predicted position per validation dot.
 * Maps prediction → target. Slopes outside [minSlope, maxSlope] fall back to an offset-only correction
 * (a wild slope from 5 noisy points would make things worse, not better).
 */
export function fitCorrection(points, { minSlope = 0.6, maxSlope = 1.8 } = {}) {
  const ok = points.filter((p) => [p.tx, p.ty, p.px, p.py].every(Number.isFinite));
  if (ok.length < 3) return { ...IDENTITY };
  const axis = (pred, target) => {
    const f = linfit(pred, target);
    if (f && f.a >= minSlope && f.a <= maxSlope) return f;
    const off = target.reduce((s, v, i) => s + v - pred[i], 0) / target.length;
    return { a: 1, b: off };
  };
  const fx = axis(ok.map((p) => p.px), ok.map((p) => p.tx));
  const fy = axis(ok.map((p) => p.py), ok.map((p) => p.ty));
  return { ax: fx.a, bx: fx.b, ay: fy.a, by: fy.b };
}

export const applyCorrection = (c, x, y) => ({ x: c.ax * x + c.bx, y: c.ay * y + c.by });

/** Implicit drift correction from clicks. */
export function createDriftCorrector({ alpha = 0.25, maxErrPx = 220, maxOffsetPx = 200 } = {}) {
  let dx = 0, dy = 0, n = 0;
  return {
    /** target = click point; gaze = corrected gaze estimate just before the click. Returns whether it was used. */
    noteClick(target, gaze) {
      if (!gaze || !Number.isFinite(gaze.x)) return false;
      const ex = target.x - gaze.x, ey = target.y - gaze.y;
      if (Math.hypot(ex, ey) > maxErrPx) return false; // probably not looking at what they clicked
      dx = Math.max(-maxOffsetPx, Math.min(maxOffsetPx, dx + alpha * ex));
      dy = Math.max(-maxOffsetPx, Math.min(maxOffsetPx, dy + alpha * ey));
      n++;
      return true;
    },
    apply: (x, y) => ({ x: x + dx, y: y + dy }),
    offset: () => ({ dx: Math.round(dx), dy: Math.round(dy), n }),
    reset() { dx = 0; dy = 0; n = 0; },
  };
}

/** Holds the point steady during fixations; follows real moves. */
export function createFixationStabilizer({ windowMs = 300, dispersionPx = 90, saccadeMs = 80, driftAlpha = 0.08 } = {}) {
  const buf = [];
  let anchor = null; // { x, y }
  let outsideSince = null;
  return {
    step({ x, y, t }) {
      buf.push({ x, y, t });
      while (buf.length && t - buf[0].t > windowMs) buf.shift();
      if (anchor) {
        if (Math.hypot(x - anchor.x, y - anchor.y) <= dispersionPx) {
          outsideSince = null;
          anchor = { x: anchor.x + driftAlpha * (x - anchor.x), y: anchor.y + driftAlpha * (y - anchor.y) }; // slow follow
          return { x: anchor.x, y: anchor.y, fixating: true };
        }
        if (outsideSince == null) outsideSince = t;
        if (t - outsideSince < saccadeMs) return { x: anchor.x, y: anchor.y, fixating: true }; // a single noisy sample
        anchor = null;
        outsideSince = null;
      }
      // not fixating: a new fixation starts once the recent window is compact enough
      if (buf.length >= 3 && t - buf[0].t >= windowMs * 0.6) {
        const xs = buf.map((s) => s.x), ys = buf.map((s) => s.y);
        if (Math.max(...xs) - Math.min(...xs) + (Math.max(...ys) - Math.min(...ys)) <= dispersionPx * 1.5) {
          anchor = { x: xs.reduce((a, b) => a + b, 0) / xs.length, y: ys.reduce((a, b) => a + b, 0) / ys.length };
          return { x: anchor.x, y: anchor.y, fixating: true };
        }
      }
      return { x, y, fixating: false };
    },
    reset() { buf.length = 0; anchor = null; outsideSince = null; },
  };
}
