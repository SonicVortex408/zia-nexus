// Focus / Struggle / Abandon with hysteresis. Rule-based (Semester 1); thresholds live in config.
// 'unknown' = tracking quality too poor to say anything. Lost tracking is NEVER read as abandonment.
export function createIntentTracker(cfg) {
  let state = "unknown";
  let since = 0;
  let quality = "ok";
  let lastAction = -Infinity; // click / scroll / key
  let lastAny = -Infinity; // any input incl. pointer move
  let firstSampleT = null;
  const samples = [];

  function feedSample({ t, onAOI }) {
    if (firstSampleT == null) firstSampleT = t;
    samples.push({ t, onAOI });
    const cut = t - cfg.abandonWindowMs;
    while (samples.length && samples[0].t < cut) samples.shift();
  }
  function noteActivity(t, kind = "action") {
    lastAny = Math.max(lastAny, t);
    if (kind === "action") lastAction = Math.max(lastAction, t);
  }
  const setQuality = (q) => (quality = q);

  function sampleStats(now) {
    const win = samples.filter((s) => s.t >= now - cfg.abandonWindowMs);
    const recent = samples.filter((s) => s.t >= now - 2000);
    const nullFraction = win.length ? win.filter((s) => !s.onAOI).length / win.length : 1;
    return { n: win.length, nullFraction, rateHz: recent.length / 2 };
  }

  function evaluate({ short, long }, now) {
    const st = sampleStats(now);
    const evidence = { ...st, quality };
    let next;
    if (quality !== "ok" || st.rateHz < cfg.minSampleRateHz) next = "unknown";
    else {
      const a = cfg.abandon, s = cfg.struggle, f = cfg.focus;
      const enough = firstSampleT != null && now - firstSampleT >= cfg.abandonWindowMs * 0.75;
      const abandonNow = enough && st.nullFraction >= a.minNullFraction && now - lastAny >= a.minInactivityMs;
      const struggleNow =
        long.transitions >= s.minTransitions && long.distinctCards <= s.maxDistinct &&
        long.revisits >= s.minRevisits && now - lastAction >= cfg.windowMs;
      const focusNow =
        short.topShare >= f.minTopShare && short.topDwellMs >= f.minTopDwellMs && short.transitions <= f.maxTransitions;

      // exits are looser than entries (hysteresis)
      const stay =
        (state === "abandon" && enough && st.nullFraction >= a.exitNullFraction && now - lastAny >= a.minInactivityMs / 2) ||
        (state === "struggle" && long.transitions >= s.exitTransitions && now - lastAction >= cfg.windowMs / 2) ||
        (state === "focus" && short.topShare >= f.exitTopShare && short.totalDwellMs > 0);

      if (abandonNow) next = "abandon";
      else if (struggleNow) next = "struggle";
      else if (focusNow) next = "focus";
      else if (stay) next = state;
      else next = "idle";
      evidence.features = { transitions: long.transitions, distinct: long.distinctCards, revisits: long.revisits, topShare: short.topShare, topDwellMs: short.topDwellMs };
    }
    // minimum state duration (except dropping to 'unknown' on lost quality)
    if (next !== state && next !== "unknown" && state !== "unknown" && now - since < cfg.minStateMs) next = state;
    const changed = next !== state;
    const prev = state;
    if (changed) (state = next), (since = now);
    return { state, prev, changed, since, evidence };
  }

  return { feedSample, noteActivity, setQuality, evaluate, state: () => state };
}
