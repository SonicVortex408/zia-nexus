// A/B analysis of the study corpus: adaptive ZIA vs static baseline (between-subjects).
// Pure functions over exported events, so the same code runs on the researcher page and in tests / notebooks.
//   per participant × task : completion time, success (target reached), errors (wrong products viewed / added)
//   per participant        : SUS, adaptation counts (reveals, false triggers, dismissals), tracking-quality drops
//   per metric             : descriptives per arm + Welch t, Mann–Whitney U, Cohen's d (numbers) / Fisher exact (rates)
// Small samples (10–15 participants): report U and exact-ish p alongside t; never rely on one test alone.
import { summarize } from "./corpus.js";

// ── statistics ─────────────────────────────────────────────────────────────────
export function describe(xs) {
  const v = xs.filter(Number.isFinite);
  const n = v.length;
  if (!n) return { n: 0, mean: null, sd: null, median: null, min: null, max: null };
  const mean = v.reduce((a, b) => a + b, 0) / n;
  const sd = n > 1 ? Math.sqrt(v.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1)) : 0;
  const s = [...v].sort((a, b) => a - b);
  const median = n % 2 ? s[n >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2;
  return { n, mean, sd, median, min: s[0], max: s[n - 1] };
}

function lgamma(x) {
  const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
  let y = x;
  const tmp = x + 5.5 - (x + 0.5) * Math.log(x + 5.5);
  let ser = 1.000000000190015;
  for (const ci of c) ser += ci / ++y;
  return -tmp + Math.log((2.5066282746310005 * ser) / x);
}
function betacf(a, b, x) {
  const EPS = 3e-14, FPMIN = 1e-300;
  let c = 1, d = 1 - ((a + b) * x) / (a + 1);
  if (Math.abs(d) < FPMIN) d = FPMIN;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= 300; m++) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((a - 1 + m2) * (a + m2));
    d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d; h *= d * c;
    aa = (-(a + m) * (a + b + m) * x) / ((a + m2) * (a + 1 + m2));
    d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < EPS) break;
  }
  return h;
}
/** Regularised incomplete beta I_x(a, b). */
export function ibeta(x, a, b) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  return x < (a + 1) / (a + b + 2) ? (bt * betacf(a, b, x)) / a : 1 - (bt * betacf(b, a, 1 - x)) / b;
}
/** Two-sided p for Student t with df degrees of freedom. */
export const tTwoSided = (t, df) => (Number.isFinite(t) && df > 0 ? ibeta(df / (df + t * t), df / 2, 0.5) : null);

/** Standard normal CDF (Abramowitz & Stegun 7.1.26 erf, |error| < 1.5e-7). */
export function normCdf(z) {
  const x = Math.abs(z) / Math.SQRT2;
  const k = 1 / (1 + 0.3275911 * x);
  const erf = 1 - (((((1.061405429 * k - 1.453152027) * k + 1.421413741) * k - 0.284496736) * k + 0.254829592) * k) * Math.exp(-x * x);
  return z >= 0 ? 0.5 * (1 + erf) : 0.5 * (1 - erf);
}

export function welchT(a, b) {
  const A = describe(a), B = describe(b);
  if (A.n < 2 || B.n < 2) return null;
  const va = A.sd ** 2 / A.n, vb = B.sd ** 2 / B.n;
  if (va + vb === 0) return null;
  const t = (A.mean - B.mean) / Math.sqrt(va + vb);
  const df = (va + vb) ** 2 / (va ** 2 / (A.n - 1) + vb ** 2 / (B.n - 1));
  return { t, df, p: tTwoSided(t, df) };
}

export function cohensD(a, b) {
  const A = describe(a), B = describe(b);
  if (A.n < 2 || B.n < 2) return null;
  const sp = Math.sqrt(((A.n - 1) * A.sd ** 2 + (B.n - 1) * B.sd ** 2) / (A.n + B.n - 2));
  return sp ? (A.mean - B.mean) / sp : null;
}

/** Mann–Whitney U with tie correction; normal approximation with continuity correction. */
export function mannWhitney(a, b) {
  const x = a.filter(Number.isFinite), y = b.filter(Number.isFinite);
  const n1 = x.length, n2 = y.length;
  if (!n1 || !n2) return null;
  const all = [...x.map((v) => ({ v, g: 0 })), ...y.map((v) => ({ v, g: 1 }))].sort((p, q) => p.v - q.v);
  const ranks = new Array(all.length);
  let tieTerm = 0;
  for (let i = 0; i < all.length; ) {
    let j = i;
    while (j + 1 < all.length && all[j + 1].v === all[i].v) j++;
    const r = (i + j + 2) / 2;
    for (let k = i; k <= j; k++) ranks[k] = r;
    const tcount = j - i + 1;
    tieTerm += tcount ** 3 - tcount;
    i = j + 1;
  }
  const r1 = all.reduce((acc, p, i) => acc + (p.g === 0 ? ranks[i] : 0), 0);
  const U1 = r1 - (n1 * (n1 + 1)) / 2;
  const U = Math.min(U1, n1 * n2 - U1);
  const N = n1 + n2;
  const sigma = Math.sqrt(((n1 * n2) / 12) * (N + 1 - tieTerm / (N * (N - 1))));
  if (!sigma) return { U, z: 0, p: 1 };
  const z = (Math.abs(U1 - (n1 * n2) / 2) - 0.5) / sigma;
  return { U, z, p: Math.min(1, 2 * (1 - normCdf(Math.max(0, z)))) };
}

const lfact = (n) => lgamma(n + 1);
/** Fisher exact test, two-sided, for [[a, b], [c, d]]. */
export function fisherExact(a, b, c, d) {
  const r1 = a + b, r2 = c + d, c1 = a + c, n = r1 + r2;
  if (!n) return null;
  const lp = (k) => lfact(r1) + lfact(r2) + lfact(c1) + lfact(n - c1) - lfact(n) - lfact(k) - lfact(r1 - k) - lfact(c1 - k) - lfact(r2 - c1 + k);
  const obs = lp(a);
  let p = 0;
  for (let k = Math.max(0, c1 - r2); k <= Math.min(r1, c1); k++) {
    const l = lp(k);
    if (l <= obs + 1e-7) p += Math.exp(l);
  }
  return { p: Math.min(1, p) };
}

// ── corpus → participants ──────────────────────────────────────────────────────
/** Merge exports from several lab browsers; duplicate events (same session, id, time) are dropped. */
export function mergeEvents(...lists) {
  const seen = new Set();
  const out = [];
  for (const list of lists)
    for (const e of list || []) {
      const k = `${e.sessionId}|${e.id}|${e.type}|${e.epochMs ?? e.t}`;
      if (seen.has(k)) continue;
      seen.add(k);
      out.push(e);
    }
  return out.sort((a, b) => (a.epochMs ?? a.t) - (b.epochMs ?? b.t));
}

export function parseNDJSON(text) {
  const out = [];
  for (const line of String(text).split(/\r?\n/)) {
    const l = line.trim();
    if (!l) continue;
    try {
      out.push(JSON.parse(l));
    } catch {
      /* skip malformed line */
    }
  }
  return out;
}

const time = (e) => e.epochMs ?? e.t;
const isUI = (e, action) => e.type === "ui" && e.action === action;

/**
 * tasks: { [taskId]: { answers: string[], action?: 'product_view' | 'add_to_cart' } }
 * Returns one row per participant (participantId, else sessionId).
 */
export function participantRows(events, { tasks = {}, includeDemo = false, includeResearcher = false } = {}) {
  const groups = new Map();
  for (const e of events) {
    if (!includeDemo && e.demo) continue;
    if (!includeResearcher && e.role === "researcher") continue;
    const id = e.participantId ?? e.sessionId;
    if (!id) continue;
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id).push(e);
  }
  const rows = [];
  for (const [id, evs] of groups) {
    evs.sort((a, b) => time(a) - time(b));
    const modes = {};
    for (const e of evs) if (e.studyMode) modes[e.studyMode] = (modes[e.studyMode] || 0) + 1;
    // a participant who switched adaptive help off (accessibility settings) is set aside, not counted as static
    const optedOut = evs.some((e) => e.type === "session" && e.action === "adaptive_opt_out" && e.on);
    const arm = optedOut ? "opted_out" : Object.entries(modes).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "unknown";

    const taskRows = {};
    for (const [taskId, spec] of Object.entries(tasks)) {
      const done = evs.filter((e) => isUI(e, "task_complete") && e.taskId === taskId).pop();
      if (!done) continue;
      const start = evs.filter((e) => isUI(e, "task_start") && e.taskId === taskId && time(e) <= time(done)).pop();
      const t0 = start ? time(start) : time(done) - (done.durationMs ?? 0);
      const t1 = time(done);
      const inWin = evs.filter((e) => time(e) >= t0 && time(e) <= t1);
      const action = spec.action ?? "product_view";
      const touched = inWin.filter((e) => (isUI(e, "product_view") || isUI(e, "add_to_cart")) && e.productId);
      const success = touched.some((e) => e.action === action && spec.answers.includes(e.productId));
      const errors = touched.filter((e) => !spec.answers.includes(e.productId)).length;
      const ms = Number.isFinite(done.durationMs) && done.durationMs > 0 ? done.durationMs : t1 - t0;
      taskRows[taskId] = {
        durationSec: ms / 1000, success, errors,
        reveals: inWin.filter((e) => isUI(e, "expand")).length,
        manualDetails: inWin.filter((e) => isUI(e, "details_open")).length,
      };
    }

    const sus = evs.filter((e) => isUI(e, "sus_submit") && Number.isFinite(e.score)).pop()?.score ?? null;
    const s = summarize(evs);
    const done = Object.values(taskRows);
    rows.push({
      participantId: id, arm, sessions: new Set(evs.map((e) => e.sessionId).filter(Boolean)).size,
      tasks: taskRows,
      tasksCompleted: done.length,
      totalTimeSec: done.length ? done.reduce((a, r) => a + r.durationSec, 0) : null,
      successRate: done.length ? done.filter((r) => r.success).length / done.length : null,
      errors: done.length ? done.reduce((a, r) => a + r.errors, 0) : null,
      sus,
      reveals: s.reveals, falseTriggers: s.falseTriggers, dismissals: s.dismissals, wouldReveal: s.wouldHaveRevealed,
      qualityDrops: evs.filter((e) => e.type === "quality" && e.state !== "ok").length,
      calibrationErrorPx: evs.filter((e) => e.type === "calibration" && Number.isFinite(e.meanErrorPx)).pop()?.meanErrorPx ?? null,
    });
  }
  return rows.sort((a, b) => String(a.participantId).localeCompare(String(b.participantId), undefined, { numeric: true }));
}

// ── report ─────────────────────────────────────────────────────────────────────
function numericComparison(metric, a, b) {
  return { metric, kind: /** @type {const} */ ("numeric"), adaptive: describe(a), static: describe(b), welch: welchT(a, b), mannWhitney: mannWhitney(a, b), cohensD: cohensD(a, b) };
}
function rateComparison(metric, a, b) {
  const sa = a.filter(Boolean).length, sb = b.filter(Boolean).length;
  return {
    metric, kind: /** @type {const} */ ("rate"),
    adaptive: { n: a.length, successes: sa, rate: a.length ? sa / a.length : null },
    static: { n: b.length, successes: sb, rate: b.length ? sb / b.length : null },
    fisher: a.length && b.length ? fisherExact(sa, a.length - sa, sb, b.length - sb) : null,
  };
}

export function analyzeStudy(events, opts = {}) {
  const rows = participantRows(events, opts);
  const by = (arm) => rows.filter((r) => r.arm === arm);
  const A = by("adaptive"), S = by("static");
  const col = (rs, f) => rs.map(f).filter((v) => v != null);
  const comparisons = [];
  for (const taskId of Object.keys(opts.tasks || {})) {
    const ta = A.map((r) => r.tasks[taskId]).filter(Boolean), ts = S.map((r) => r.tasks[taskId]).filter(Boolean);
    comparisons.push(numericComparison(`${taskId} time (s)`, ta.map((r) => r.durationSec), ts.map((r) => r.durationSec)));
    comparisons.push(numericComparison(`${taskId} errors`, ta.map((r) => r.errors), ts.map((r) => r.errors)));
    comparisons.push(rateComparison(`${taskId} success`, ta.map((r) => r.success), ts.map((r) => r.success)));
  }
  comparisons.push(numericComparison("total time (s)", col(A, (r) => r.totalTimeSec), col(S, (r) => r.totalTimeSec)));
  comparisons.push(numericComparison("errors (all tasks)", col(A, (r) => r.errors), col(S, (r) => r.errors)));
  comparisons.push(numericComparison("success rate", col(A, (r) => r.successRate), col(S, (r) => r.successRate)));
  comparisons.push(numericComparison("SUS", col(A, (r) => r.sus), col(S, (r) => r.sus)));

  const armEvents = (arm) => events.filter((e) => e.studyMode === arm && (opts.includeDemo || !e.demo) && (opts.includeResearcher || e.role !== "researcher"));
  return {
    generatedAt: new Date().toISOString(),
    participants: rows,
    arms: { adaptive: A.length, static: S.length, optedOut: by("opted_out").length, unknown: rows.length - A.length - S.length - by("opted_out").length },
    comparisons,
    adaptation: { adaptive: summarize(armEvents("adaptive")), static: summarize(armEvents("static")) },
    notes: [
      "Between-subjects: each participant is one arm (counterbalanced by participant number).",
      "Errors = product pages viewed or items added that are not a correct answer, between task start and finish.",
      "With n < 20 per arm prefer Mann–Whitney U and effect sizes; Welch t is reported for completeness.",
      "Static-arm 'wouldReveal' counts are shadow-mode counterfactuals and never changed the UI.",
      "Participants who turned adaptive UI off in the accessibility settings are listed as opted_out and left out of both arms.",
      "Researcher test sessions (role = researcher) are left out unless includeResearcher is set.",
    ],
  };
}

const csvCell = (v) => {
  if (v == null) return "";
  const s = typeof v === "number" ? String(+v.toFixed(4)) : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const csv = (header, rows) => [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\n");

/** Wide participant table (one row per participant) — load straight into R / SPSS / pandas. */
export function participantsToCSV(report, taskIds = []) {
  const header = ["participantId", "arm", "tasksCompleted", "totalTimeSec", "successRate", "errors", "sus", "reveals", "falseTriggers", "dismissals", "wouldReveal", "qualityDrops", "calibrationErrorPx"];
  for (const t of taskIds) header.push(`${t}_timeSec`, `${t}_success`, `${t}_errors`, `${t}_reveals`);
  const rows = report.participants.map((r) => {
    const row = header.slice(0, 13).map((k) => r[k]);
    for (const t of taskIds) {
      const x = r.tasks[t];
      row.push(x?.durationSec, x ? (x.success ? 1 : 0) : null, x?.errors, x?.reveals);
    }
    return row;
  });
  return csv(header, rows);
}

/** One row per comparison with descriptives and tests. */
export function comparisonsToCSV(report) {
  const header = ["metric", "adaptive_n", "adaptive_mean_or_rate", "adaptive_sd", "adaptive_median", "static_n", "static_mean_or_rate", "static_sd", "static_median", "welch_t", "welch_df", "welch_p", "mw_U", "mw_p", "cohens_d", "fisher_p"];
  const rows = report.comparisons.map((c) =>
    c.kind === "rate"
      ? [c.metric, c.adaptive.n, c.adaptive.rate, null, null, c.static.n, c.static.rate, null, null, null, null, null, null, null, null, c.fisher?.p]
      : [c.metric, c.adaptive.n, c.adaptive.mean, c.adaptive.sd, c.adaptive.median, c.static.n, c.static.mean, c.static.sd, c.static.median, c.welch?.t, c.welch?.df, c.welch?.p, c.mannWhitney?.U, c.mannWhitney?.p, c.cohensD, null]
  );
  return csv(header, rows);
}

/** Gate decisions with labels (Semester-2 ML training rows) as CSV. */
export function gateRowsToCSV(rows) {
  const keys = ["t", "cardId", "intent", "stage", "fixationMs", "cumulativeMs", "strategy", "strategyConfidence", "deltaMin", "pWantsDetails", "label"];
  return csv(keys, rows.map((r) => keys.map((k) => r[k])));
}

/**
 * Participant-facing attention summary (debrief): where their gaze actually went, from their own events.
 * events → { totalMs, products: [{ id, ms, share }], adaptations }
 */
export function attentionSummary(events, { top = 8 } = {}) {
  const per = {};
  let totalMs = 0;
  for (const e of events) {
    if (e.type !== "aoi_visit" || e.aoiType !== "product-card" || !e.aoiId) continue;
    const ms = Math.max(0, e.dwellMs ?? (e.end ?? 0) - (e.start ?? 0));
    per[e.aoiId] = (per[e.aoiId] || 0) + ms;
    totalMs += ms;
  }
  const products = Object.entries(per)
    .sort((a, b) => b[1] - a[1])
    .slice(0, top)
    .map(([id, ms]) => ({ id, ms: Math.round(ms), share: totalMs ? ms / totalMs : 0 }));
  const adaptations = events.filter((e) => (e.type === "ui" && e.action === "expand") || (e.type === "assist" && e.applied)).length;
  return { totalMs: Math.round(totalMs), products, adaptations };
}
