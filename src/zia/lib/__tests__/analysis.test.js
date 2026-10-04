import { describe, it, expect } from "vitest";
import { describe as stats, welchT, mannWhitney, fisherExact, cohensD, normCdf, tTwoSided, analyzeStudy, mergeEvents, parseNDJSON, participantsToCSV, comparisonsToCSV, gateRowsToCSV } from "../analysis.js";

describe("statistics", () => {
  it("descriptives", () => {
    const d = stats([1, 2, 3, 4, 5]);
    expect(d.mean).toBe(3);
    expect(d.median).toBe(3);
    expect(d.sd).toBeCloseTo(1.5811, 4);
  });
  it("Welch t matches the textbook case (t = -2, df = 8, p ≈ .0805)", () => {
    const r = welchT([1, 2, 3, 4, 5], [3, 4, 5, 6, 7]);
    expect(r.t).toBeCloseTo(-2, 6);
    expect(r.df).toBeCloseTo(8, 6);
    expect(r.p).toBeCloseTo(0.0805, 3);
  });
  it("t and normal tails", () => {
    expect(tTwoSided(2.228, 10)).toBeCloseTo(0.05, 3);
    expect(normCdf(1.96)).toBeCloseTo(0.975, 3);
    expect(normCdf(-1.96)).toBeCloseTo(0.025, 3);
  });
  it("Mann–Whitney U on fully separated groups", () => {
    const r = mannWhitney([1, 2, 3], [4, 5, 6]);
    expect(r.U).toBe(0);
    expect(r.p).toBeLessThan(0.1);
    expect(mannWhitney([1, 2, 3], [1, 2, 3]).p).toBeCloseTo(1, 5);
  });
  it("Fisher exact matches R (8/2 vs 1/5 → p ≈ .035)", () => {
    expect(fisherExact(8, 2, 1, 5).p).toBeCloseTo(0.035, 3);
    expect(fisherExact(3, 3, 3, 3).p).toBeCloseTo(1, 6);
  });
  it("Cohen's d", () => {
    expect(cohensD([1, 2, 3, 4, 5], [3, 4, 5, 6, 7])).toBeCloseTo(-1.2649, 3);
  });
});

// Two participants per arm doing task t1 (answer "a"); adaptive faster and with fewer wrong views.
let n = 0;
const ev = (pid, mode, epochMs, type, extra = {}) => ({ id: `e${++n}`, schema: "1.0.0", type, t: epochMs, epochMs, sessionId: `s-${pid}`, participantId: pid, studyMode: mode, demo: false, catalogVersion: "1", ...extra });
const ui = (pid, mode, at, action, extra = {}) => ev(pid, mode, at, "ui", { action, aoiId: "page", reason: "user_action", ...extra });
function session(pid, mode, durMs, wrong, success, sus) {
  const t0 = 1000;
  const out = [ui(pid, mode, t0, "task_start", { taskId: "t1" })];
  for (let i = 0; i < wrong; i++) out.push(ui(pid, mode, t0 + 100 + i, "product_view", { productId: `x${i}` }));
  if (success) out.push(ui(pid, mode, t0 + durMs - 10, "product_view", { productId: "a" }));
  out.push(ui(pid, mode, t0 + durMs, "task_complete", { taskId: "t1", durationMs: durMs }));
  out.push(ui(pid, mode, t0 + durMs + 1000, "sus_submit", { score: sus }));
  if (mode === "adaptive") out.push(ui(pid, mode, t0 + 200, "expand", { aoiId: "a" }));
  return out;
}

describe("analyzeStudy", () => {
  const events = [
    ...session("P-001", "adaptive", 20000, 0, true, 85),
    ...session("P-003", "adaptive", 24000, 1, true, 80),
    ...session("P-002", "static", 40000, 3, true, 65),
    ...session("P-004", "static", 46000, 4, false, 60),
    { ...ui("P-099", "adaptive", 5, "task_start", { taskId: "t1" }), demo: true },
  ];
  const tasks = { t1: { answers: ["a"], action: "product_view" } };

  it("builds one row per participant with time, success, errors, SUS and arm; demo excluded", () => {
    const r = analyzeStudy(events, { tasks });
    expect(r.participants.map((p) => p.participantId)).toEqual(["P-001", "P-002", "P-003", "P-004"]);
    const p4 = r.participants.find((p) => p.participantId === "P-004");
    expect(p4).toMatchObject({ arm: "static", sus: 60, errors: 4, successRate: 0 });
    expect(p4.tasks.t1.durationSec).toBe(46);
    expect(r.arms).toEqual({ adaptive: 2, static: 2, optedOut: 0, unknown: 0 });
    expect(r.participants.find((p) => p.participantId === "P-001").reveals).toBe(1);
  });
  it("leaves researcher test runs out unless asked, and sets aside participants who turned adaptive UI off", () => {
    const extra = [
      ev("R-001", "adaptive", 5000, "session", { action: "start", role: "researcher" }),
      ev("P-009", "adaptive", 5000, "session", { action: "start" }),
      ev("P-009", "static", 6000, "session", { action: "adaptive_opt_out", on: true, assignedMode: "adaptive" }),
    ];
    const r = analyzeStudy([...events, ...extra], { tasks });
    expect(r.participants.map((p) => p.participantId)).not.toContain("R-001");
    expect(r.participants.find((p) => p.participantId === "P-009").arm).toBe("opted_out");
    expect(r.arms).toMatchObject({ adaptive: 2, static: 2, optedOut: 1 });
    expect(analyzeStudy([...events, ...extra], { tasks, includeResearcher: true }).participants.map((p) => p.participantId)).toContain("R-001");
  });

  it("compares arms per task and overall", () => {
    const r = analyzeStudy(events, { tasks });
    const time = r.comparisons.find((c) => c.metric === "t1 time (s)");
    expect(time.adaptive.mean).toBe(22);
    expect(time.static.mean).toBe(43);
    expect(time.welch.p).toBeLessThan(0.1);
    const succ = r.comparisons.find((c) => c.metric === "t1 success");
    expect(succ.adaptive.rate).toBe(1);
    expect(succ.static.rate).toBe(0.5);
    expect(r.comparisons.find((c) => c.metric === "SUS").adaptive.mean).toBe(82.5);
  });

  it("merges multi-browser exports without double counting and round-trips NDJSON", () => {
    const text = events.map((e) => JSON.stringify(e)).join("\n") + "\nnot json\n";
    const parsed = parseNDJSON(text);
    expect(parsed).toHaveLength(events.length);
    expect(mergeEvents(events, parsed)).toHaveLength(events.length);
  });

  it("exports CSVs", () => {
    const r = analyzeStudy(events, { tasks });
    const p = participantsToCSV(r, ["t1"]).split("\n");
    expect(p[0]).toContain("t1_timeSec");
    expect(p).toHaveLength(5);
    expect(comparisonsToCSV(r).split("\n")[0]).toContain("welch_p");
    expect(gateRowsToCSV([{ t: 1, cardId: "a", label: "accepted" }])).toBe("t,cardId,intent,stage,fixationMs,cumulativeMs,strategy,strategyConfidence,deltaMin,pWantsDetails,label\n1,a,,,,,,,,,accepted");
  });
});

import { attentionSummary } from "../analysis.js";
describe("attentionSummary (debrief)", () => {
  it("ranks products by gaze dwell and counts adaptations shown", () => {
    const evs = [
      { type: "aoi_visit", aoiType: "product-card", aoiId: "a", dwellMs: 3000 },
      { type: "aoi_visit", aoiType: "product-card", aoiId: "b", dwellMs: 1000 },
      { type: "aoi_visit", aoiType: "product-card", aoiId: "a", dwellMs: 1000 },
      { type: "aoi_visit", aoiType: "filter", aoiId: "price", dwellMs: 5000 },
      { type: "ui", action: "expand", aoiId: "a" },
      { type: "assist", kind: "compare", applied: true },
      { type: "assist", kind: "compare", applied: false },
    ];
    const s = attentionSummary(evs);
    expect(s.totalMs).toBe(5000);
    expect(s.products.map((p) => p.id)).toEqual(["a", "b"]);
    expect(s.products[0].share).toBeCloseTo(0.8, 6);
    expect(s.adaptations).toBe(2);
  });
});
