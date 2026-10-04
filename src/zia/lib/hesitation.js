// Checkout micro-hesitation detector. Pure: timestamps come from the events you feed.
// Fires once when EITHER the gaze keeps returning to the order summary / checkout button without acting
// (cumulative dwell ≥ gazeMs) OR the page sits idle with no action for idleMs.
export function createHesitationTracker(cfg, t0 = 0) {
  let dwellMs = 0;
  let openStart = null;
  let lastAction = t0;
  let fired = false;
  const watch = new Set(cfg.watchTypes);
  const acts = new Set(cfg.actions);

  function feed(e) {
    if (e.type === "dwell" && watch.has(e.aoiType)) {
      if (e.kind === "confirmed") openStart = e.t - (e.dwellMs || 0);
      else if (e.kind === "end") {
        dwellMs += e.dwellMs || 0;
        openStart = null;
      }
    } else if (e.type === "ui" && acts.has(e.action)) lastAction = e.t;
  }
  function evaluate(t) {
    const gazeMs = dwellMs + (openStart != null ? t - openStart : 0);
    if (fired) return { trigger: false, gazeMs };
    let reason = null;
    if (gazeMs >= cfg.gazeMs) reason = "gaze_without_action";
    else if (t - lastAction >= cfg.idleMs) reason = "idle";
    if (reason) fired = true;
    return { trigger: Boolean(reason), reason, gazeMs: Math.round(gazeMs), idleMs: Math.round(t - lastAction) };
  }
  return { feed, evaluate, fired: () => fired };
}
