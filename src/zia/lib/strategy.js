// Visual-search strategy estimate: serial | foraging | recall  (Todi et al. 2021 §5.2)
// built on Bailly et al. 2014 (serial + directed search as gaze distributions).
//   Bailly "directed search" (gaze concentrates near a remembered target) ↔ Todi "recall".
// Bailly's equations are GENERATIVE; here they are used in reverse: the observed dwell histogram over
// reading-order positions is compared (total-variation distance) with the model histogram for the best-fit target t.
//   Eq.3  G_serial(i|t)   ∝ 1[i ≤ t]
//   Eq.4  G_directed(i|t) ∝ Normal(i; t, σ_d)     Eq.5 (novice, p=0): σ_d = l·aσ + cσ
// Constants are PRIORS from a linear-menu study; refit on pilot data.
function normalise(arr) {
  const s = arr.reduce((a, b) => a + b, 0);
  return s > 0 ? arr.map((v) => v / s) : arr.map(() => 0);
}
const tv = (p, q) => 0.5 * p.reduce((acc, v, i) => acc + Math.abs(v - q[i]), 0);

function baillyFit(hist, n, cfg) {
  const sigma = Math.max(0.5, Math.min(cfg.maxSigma, n * cfg.aSigma + cfg.cSigma));
  let bestS = { d: 1, t: 1 }, bestD = { d: 1, t: 1 };
  for (let t = 1; t <= n; t++) {
    const serial = normalise(Array.from({ length: n }, (_, k) => (k + 1 <= t ? 1 : 0)));
    const directed = normalise(Array.from({ length: n }, (_, k) => Math.exp(-((k + 1 - t) ** 2) / (2 * sigma * sigma))));
    const dS = tv(hist, serial), dD = tv(hist, directed);
    if (dS < bestS.d) bestS = { d: dS, t };
    if (dD < bestD.d) bestD = { d: dD, t };
  }
  return { serial: 1 - bestS.d, directed: 1 - bestD.d, serialTarget: bestS.t, directedTarget: bestD.t, sigma };
}

export function estimateStrategy(features, layout, cfg) {
  const unknown = (why) => ({ label: "unknown", scores: { serial: 0, foraging: 0, recall: 0 }, raw: {}, confidence: 0, evidence: { why } });
  const n = layout?.count || 0;
  if (!n) return unknown("no_layout");
  if (features.totalDwellMs < cfg.minEvidenceMs) return unknown("insufficient_dwell");

  // dwell histogram over 1-based reading-order positions
  const hist = normalise(Array.from({ length: n }, () => 0).map((_, k) => {
    const id = Object.keys(layout.byId).find((cid) => layout.byId[cid].index === k);
    return id ? features.dwellByCard[id] || 0 : 0;
  }));

  const model = baillyFit(hist, n, cfg.bailly);
  const serialRatio = features.transitions ? features.serialTransitions / features.transitions : 0;

  let familiarDwell = 0;
  for (const [id, ms] of Object.entries(features.dwellByCard)) if ((features.familiar[id] || 0) >= cfg.familiarTheta) familiarDwell += ms;
  const familiarShare = features.totalDwellMs ? familiarDwell / features.totalDwellMs : 0;

  if (features.transitions < cfg.minTransitions && familiarShare === 0) return unknown("insufficient_transitions");

  // foraging needs real groups (category anchors); a flat grid gives 0 and that is reported honestly
  let foragingRule = 0;
  if ((layout.groups?.length || 0) >= 2 && features.groupedTransitions >= 2) {
    const coherence = features.sameGroupTransitions / features.groupedTransitions;
    const gTotal = Object.values(features.groupDwell).reduce((a, b) => a + b, 0);
    const topGroupShare = gTotal ? Math.max(...Object.values(features.groupDwell)) / gTotal : 0;
    foragingRule = 0.5 * coherence + 0.5 * topGroupShare;
  }

  const w = cfg.weights;
  const raw = {
    serial: w.serialRule * serialRatio + w.serialModel * model.serial,
    recall: w.recallRule * familiarShare + w.recallModel * model.directed * (familiarShare > 0 ? 1 : 0.5),
    foraging: foragingRule,
  };
  const total = raw.serial + raw.recall + raw.foraging;
  if (total <= 1e-9) return unknown("no_signal");
  const scores = { serial: raw.serial / total, foraging: raw.foraging / total, recall: raw.recall / total };
  const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  const [label, top] = sorted[0];
  const margin = top - sorted[1][1];
  const evidenceFactor = Math.min(1, features.totalDwellMs / (cfg.minEvidenceMs * 2));
  const confidence = evidenceFactor * Math.min(1, raw[label]) * (0.5 + 0.5 * margin);
  return { label, scores, raw, confidence, evidence: { serialRatio, familiarShare, foragingRule, model } };
}
