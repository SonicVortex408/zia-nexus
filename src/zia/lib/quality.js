// Live tracking-quality monitor. Pure: only the timestamps you pass in are used (replayable, testable).
// Failure modes it separates from user behaviour (none of them may ever read as intent):
//   lost  — sample rate collapsed: face out of view, camera stalled, tab throttled
//   poor  — samples arrive but are unreliable: low light (frame luminance), heavy jitter, mostly off-screen,
//           or the head moved away from where it was at calibration (appearance-based gaze models do not
//           transfer across head poses — the eye patch looks different from a new position)
// Hysteresis: a problem must persist cfg.enterMs before quality drops, and be absent cfg.recoverMs to recover.
const median = (arr) => {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

export function createQualityMonitor(cfg) {
  const samples = [];
  let luma = null;
  let head = null; // { shift, scale } relative to the pose at calibration
  let state = "ok";
  let candidate = null; // { state, since }
  let started = null;

  /** s = { t, x, y, rawX, rawY, vw, vh } — x/y smoothed, raw = WebGazer prediction, vw/vh = viewport size */
  function feed(s) {
    if (started == null) started = s.t;
    samples.push(s);
    const cut = s.t - cfg.windowMs;
    while (samples.length && samples[0].t < cut) samples.shift();
  }
  const setLuma = (v) => (luma = Number.isFinite(v) ? v : null);
  /** h = { shift: face-centre move / face size, scale: face size / size at calibration }, or null if unknown */
  const setHead = (h) => (head = h && Number.isFinite(h.shift) && Number.isFinite(h.scale) ? h : null);

  function metrics(now) {
    const win = samples.filter((s) => s.t >= now - cfg.windowMs);
    const rateHz = win.length / (cfg.windowMs / 1000);
    const jitterPx = median(win.map((s) => Math.hypot((s.rawX ?? s.x) - s.x, (s.rawY ?? s.y) - s.y)));
    const m = cfg.offscreenMarginPx;
    const off = win.filter((s) => {
      const x = s.rawX ?? s.x, y = s.rawY ?? s.y;
      return x < -m || y < -m || (s.vw && x > s.vw + m) || (s.vh && y > s.vh + m);
    }).length;
    return { rateHz, jitterPx: Math.round(jitterPx), offscreen: win.length ? off / win.length : 0, luma, n: win.length, headShift: head ? +head.shift.toFixed(2) : null, headScale: head ? +head.scale.toFixed(2) : null };
  }

  function classify(mx, now) {
    const reasons = [];
    // the very first window is still filling: do not call it lost
    const warm = started != null && now - started >= cfg.windowMs;
    if (warm && mx.rateHz < cfg.lostHz) return { state: "lost", reasons: ["no_samples"] };
    if (warm && mx.rateHz < cfg.minHz) reasons.push("low_rate");
    if (mx.luma != null && mx.luma < cfg.minLuma) reasons.push("low_light");
    if (mx.n >= 3 && mx.jitterPx > cfg.maxJitterPx) reasons.push("jitter");
    if (mx.n >= 3 && mx.offscreen > cfg.maxOffscreen) reasons.push("offscreen");
    if (cfg.head && head && (head.shift > cfg.head.maxShift || head.scale < cfg.head.minScale || head.scale > cfg.head.maxScale)) reasons.push("head_moved");
    return { state: reasons.length ? "poor" : "ok", reasons };
  }

  /** Returns { state, prev, changed, reasons, metrics }. */
  function evaluate(now) {
    const mx = metrics(now);
    const c = classify(mx, now);
    const prev = state;
    if (c.state === state) candidate = null;
    else {
      if (!candidate || candidate.state !== c.state) candidate = { state: c.state, since: now };
      const need = c.state === "ok" ? cfg.recoverMs : cfg.enterMs;
      if (now - candidate.since >= need) {
        state = c.state;
        candidate = null;
      }
    }
    return { state, prev, changed: state !== prev, reasons: c.reasons, metrics: mx };
  }

  function reset() {
    samples.length = 0;
    state = "ok";
    candidate = null;
    started = null;
  }

  return { feed, setLuma, setHead, evaluate, reset, state: () => state };
}

/** Mean luminance (Rec. 601) of an RGBA pixel buffer, 0–255. */
export function meanLuma(data) {
  let sum = 0;
  const n = data.length / 4;
  for (let i = 0; i < data.length; i += 4) sum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
  return n ? sum / n : 0;
}

/** Face centre and size from WebGazer's face mesh ([[x,y,z], …] in video pixels). */
export function faceBox(mesh) {
  if (!Array.isArray(mesh) || mesh.length < 10) return null;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const p of mesh) {
    if (!p || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue;
    minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]); minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]);
  }
  const size = Math.max(maxX - minX, maxY - minY);
  return size > 0 ? { cx: (minX + maxX) / 2, cy: (minY + maxY) / 2, size } : null;
}
/** Pose change relative to a baseline face box. */
export const headChange = (base, now) => (base && now ? { shift: Math.hypot(now.cx - base.cx, now.cy - base.cy) / base.size, scale: now.size / base.size } : null);
