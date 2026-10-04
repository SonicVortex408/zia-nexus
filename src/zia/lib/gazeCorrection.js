// Accuracy + stability layer between WebGazer and the rest of the pipeline. Pure: timestamps are passed in.
//
//  1. fitCorrection   per-axis linear fit from the 5-dot validation (WebGazer predictions are typically
//                     offset AND compressed toward the screen centre; x' = a·x + b removes both).
//  1b. chooseCorrection  picks identity / affine / 2nd-order polynomial by leave-one-out error (9-dot check).
//  2. driftCorrector  implicit recalibration: a click on a button/link is (almost always) where the eye is;
//                     residuals build a local RBF correction field. Never touches WebGazer's model.
//  4. oneEuroFilter   speed-adaptive smoothing for the participant-visible bubble.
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

export function applyCorrection(c, x, y) {
  if (c?.kind === "poly") {
    const f = polyFeatures(x / c.W - 0.5, y / c.H - 0.5);
    return { x: c.W * (dot(f, c.cx) + 0.5), y: c.H * (dot(f, c.cy) + 0.5) };
  }
  return { x: c.ax * x + c.bx, y: c.ay * y + c.by };
}

// ── 2nd-order polynomial mapping (Cerrolaza, Villanueva & Cabeza, ETRA 2008 / ETRA 2012) ─────────────
// x' = a0 + a1·u + a2·v + a3·u² + a4·u·v + a5·v² + a6·u³ + a7·v³  (u, v = screen-normalised prediction)
// Quadratic terms capture asymmetry and corner skew; the cubic terms capture SYMMETRIC edge compression
// (ridge shrinkage that grows toward both edges) — which looks perfectly linear through only 3 levels per
// axis, so the validation grid uses 5 levels per axis (13 dots).
// Fitted with a small ridge penalty on the non-linear terms only, so with little evidence it degrades
// gracefully to the affine fit instead of over-fitting 9 noisy points.
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const polyFeatures = (u, v) => [1, u, v, u * u, u * v, v * v, u * u * u, v * v * v];

/** Solve A·x = b (small dense system, Gaussian elimination with partial pivoting). */
function solve(A, b) {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let piv = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[piv][c])) piv = r;
    if (Math.abs(M[piv][c]) < 1e-12) return null;
    [M[c], M[piv]] = [M[piv], M[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r][c] / M[c][c];
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  return M.map((row, i) => row[n] / row[i]);
}

function ridgeFit(X, y, penalty) {
  const k = X[0].length;
  const A = Array.from({ length: k }, (_, i) => Array.from({ length: k }, (_, j) => X.reduce((s, r) => s + r[i] * r[j], 0) + (i === j ? penalty[i] : 0)));
  const b = Array.from({ length: k }, (_, i) => X.reduce((s, r, n) => s + r[i] * y[n], 0));
  return solve(A, b);
}

/** points: [{tx,ty,px,py}] in pixels. Returns a poly model or null. */
export function fitPolynomialCorrection(points, { W, H, lambda = 0.0005 } = {}) {
  if (points.length < 9) return null;
  const X = points.map((p) => polyFeatures(p.px / W - 0.5, p.py / H - 0.5));
  const pen = [0, 0, 0, lambda, lambda, lambda, lambda, lambda]; // shrink only the non-linear terms
  const cx = ridgeFit(X, points.map((p) => p.tx / W - 0.5), pen);
  const cy = ridgeFit(X, points.map((p) => p.ty / H - 0.5), pen);
  return cx && cy ? { kind: "poly", W, H, cx, cy } : null;
}

const meanErr = (model, pts) => pts.reduce((s, p) => { const c = applyCorrection(model, p.px, p.py); return s + Math.hypot(c.x - p.tx, c.y - p.ty); }, 0) / pts.length;

/** Leave-one-out error: honest estimate of how a model does on a point it was not fitted to. */
function looError(fit, pts) {
  let s = 0;
  for (let i = 0; i < pts.length; i++) {
    const m = fit(pts.filter((_, j) => j !== i));
    if (!m) return Infinity;
    s += meanErr(m, [pts[i]]);
  }
  return s / pts.length;
}

/** Corrected corners must stay near the screen: a curve that explodes outside the data is rejected. */
function sane(model, W, H) {
  for (const [x, y] of [[0, 0], [W, 0], [0, H], [W, H], [W / 2, H / 2]]) {
    const c = applyCorrection(model, x, y);
    if (!(c.x > -0.4 * W && c.x < 1.4 * W && c.y > -0.4 * H && c.y < 1.4 * H)) return false;
  }
  return true;
}

/**
 * Picks identity | affine | polynomial by leave-one-out error (the model must beat the simpler one on
 * points it has not seen). Returns { model, kind, looErrorPx: { identity, affine, poly } }.
 */
export function chooseCorrection(points, { W, H, minSlope = 0.6, maxSlope = 1.8, lambda = 0.0005 } = {}) {
  const pts = points.filter((p) => [p.tx, p.ty, p.px, p.py].every(Number.isFinite));
  const fitA = (ps) => fitCorrection(ps, { minSlope, maxSlope });
  const fitP = (ps) => fitPolynomialCorrection(ps, { W, H, lambda });
  const lo = { identity: pts.length ? meanErr({ ...IDENTITY }, pts) : Infinity, affine: pts.length >= 4 ? looError(fitA, pts) : Infinity, poly: pts.length >= 10 ? looError(fitP, pts) : Infinity };
  let kind = "identity", model = { ...IDENTITY };
  if (lo.affine < lo.identity) (kind = "affine"), (model = fitA(pts));
  const poly = lo.poly < Math.min(lo.affine, lo.identity) * 0.95 ? fitP(pts) : null; // must win clearly
  if (poly && sane(poly, W, H)) (kind = "poly"), (model = poly);
  return { model, kind, looErrorPx: Object.fromEntries(Object.entries(lo).map(([k, v]) => [k, Number.isFinite(v) ? Math.round(v) : null])) };
}

/**
 * Implicit drift correction from clicks, as a LOCAL correction field (Gaussian RBF interpolation):
 *   offset(p) = Σ wᵢ·rᵢ / (Σ wᵢ + w₀),   wᵢ = exp(−|p − cᵢ|² / 2σ²)
 * cᵢ = click position, rᵢ = offset needed there. A click on the right edge fixes the right edge; far from
 * any click the offset fades to 0 (w₀). Clicks the gaze was nowhere near are ignored (not looked at).
 */
export function createDriftCorrector({ maxErrPx = 220, maxOffsetPx = 200, sigmaPx = 260, w0 = 0.25, maxPoints = 40 } = {}) {
  let pts = []; // { x, y, rx, ry }
  let n = 0;
  const field = (x, y) => {
    let sw = 0, sx = 0, sy = 0;
    for (const p of pts) {
      const w = Math.exp(-((x - p.x) ** 2 + (y - p.y) ** 2) / (2 * sigmaPx * sigmaPx));
      sw += w; sx += w * p.rx; sy += w * p.ry;
    }
    return { dx: sx / (sw + w0), dy: sy / (sw + w0) };
  };
  const clamp = (v) => Math.max(-maxOffsetPx, Math.min(maxOffsetPx, v));
  return {
    /** target = click point; gaze = corrected gaze estimate just before the click. Returns whether it was used. */
    noteClick(target, gaze) {
      if (!gaze || !Number.isFinite(gaze.x)) return false;
      const ex = target.x - gaze.x, ey = target.y - gaze.y;
      if (Math.hypot(ex, ey) > maxErrPx) return false; // probably not looking at what they clicked
      const cur = field(target.x, target.y);
      pts.push({ x: target.x, y: target.y, rx: clamp(cur.dx + ex), ry: clamp(cur.dy + ey) });
      if (pts.length > maxPoints) pts.shift();
      n++;
      return true;
    },
    apply(x, y) { const f = field(x, y); return { x: x + f.dx, y: y + f.dy }; },
    offset() {
      const m = pts.length ? pts.reduce((a, p) => ({ dx: a.dx + p.rx / pts.length, dy: a.dy + p.ry / pts.length }), { dx: 0, dy: 0 }) : { dx: 0, dy: 0 };
      return { dx: Math.round(m.dx), dy: Math.round(m.dy), n, points: pts.length };
    },
    reset() { pts = []; n = 0; },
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

/**
 * 1€ filter (Casiez, Roussel & Vogel, CHI 2012): a low-pass whose cutoff rises with speed.
 *   fc = minCutoff + β·|ẋ|,   τ = 1 / (2π·fc),   α = 1 / (1 + τ/Tₑ),   x̂ᵢ = α·xᵢ + (1 − α)·x̂ᵢ₋₁
 * Slow / still gaze → low cutoff → no jitter. Fast saccade → high cutoff → little lag.
 */
export function createOneEuroFilter({ minCutoff = 0.6, beta = 0.007, dCutoff = 1.0 } = {}) {
  const alpha = (cutoff, dt) => 1 / (1 + 1 / (2 * Math.PI * cutoff) / dt);
  let prev = null; // { x, y, dx, dy, t }
  return {
    step(x, y, tMs) {
      if (!prev) { prev = { x, y, dx: 0, dy: 0, t: tMs }; return { x, y }; }
      const dt = Math.max(1e-3, (tMs - prev.t) / 1000);
      const ad = alpha(dCutoff, dt);
      const dx = ad * ((x - prev.x) / dt) + (1 - ad) * prev.dx;
      const dy = ad * ((y - prev.y) / dt) + (1 - ad) * prev.dy;
      const ax = alpha(minCutoff + beta * Math.abs(dx), dt);
      const ay = alpha(minCutoff + beta * Math.abs(dy), dt);
      prev = { x: ax * x + (1 - ax) * prev.x, y: ay * y + (1 - ay) * prev.y, dx, dy, t: tMs };
      return { x: prev.x, y: prev.y };
    },
    reset() { prev = null; },
  };
}
