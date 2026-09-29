// Simulate-before-morph (Quade et al. 2010 idea; Todi et al. 2021 conservative objective).
// One-step look-ahead: expected seconds saved by revealing details vs. expected disruption.
//   Δ_s = p · T_saved − (1−p) · (surprise_s + occlusion_s)
//   T_saved = T_point (Fitts) + page load + back        (reading time cancels: both paths read)
//   p = logistic(cumulative dwell)  — probability the user wanted the details (PILOT: fit on your data)
// Δ is computed per strategy; the gate uses the MINIMUM over plausible strategies (conservative).
export const fitts = (p, D, W) => p.a + p.b * Math.log2(1 + D / Math.max(W, 1));
export const logistic = (x, mid, slope) => 1 / (1 + Math.exp(-(x - mid) / slope));

const STRATS = ["serial", "foraging", "recall"];

export function predictDelta(input, cfg, plausible = 0.2) {
  const { cumulativeDwellMs, distancePx, widthPx, strategyScores, intentState } = input;
  const D = Number.isFinite(distancePx) ? distancePx : cfg.fallbackDistancePx;
  const tPoint = fitts(cfg.fitts, D, widthPx || 200);
  const tSaved = tPoint + cfg.pageNavSec + cfg.backSec;
  let p = logistic(cumulativeDwellMs / 1000, cfg.wantDetails.midSec, cfg.wantDetails.slopeSec);
  if (intentState === "struggle") p = Math.min(1, p * cfg.wantDetails.struggleBoost);

  const byStrategy = {};
  for (const s of STRATS) {
    const cost = cfg.surprise[s] + cfg.occlusion[s];
    byStrategy[s] = { delta: p * tSaved - (1 - p) * cost, cost };
  }
  const plaus = STRATS.filter((s) => (strategyScores?.[s] ?? 1) >= plausible);
  const set = plaus.length ? plaus : STRATS;
  const deltaMin = Math.min(...set.map((s) => byStrategy[s].delta));
  const deltaWeighted = STRATS.reduce((acc, s) => acc + (strategyScores?.[s] ?? 1 / 3) * byStrategy[s].delta, 0);
  return { pWantsDetails: p, tPoint, tSaved, byStrategy, plausible: plaus, deltaMin, deltaWeighted };
}
