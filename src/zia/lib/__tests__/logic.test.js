import { describe, it, expect } from "vitest";
import { createEventQueue } from "../eventQueue.js";
import { computeLayout } from "../layout.js";
import { createScanpath } from "../scanpath.js";
import { estimateStrategy } from "../strategy.js";
import { createIntentTracker } from "../intent.js";
import { createStageTracker } from "../stage.js";
import { predictDelta } from "../costModel.js";
import { createGate } from "../gate.js";
import { modeForParticipant, assignStudyMode } from "../studyMode.js";
import { LOGIC_CONFIG as C } from "../config.js";
import { validateEvent } from "../contracts.js";

const memStorage = (quota = Infinity) => {
  const m = new Map();
  return { m, getItem: (k) => (m.has(k) ? m.get(k) : null), removeItem: (k) => m.delete(k),
    setItem(k, v) { const size = [...m.values()].reduce((a, b) => a + b.length, 0) + v.length; if (size > quota) throw new Error("QuotaExceededError"); m.set(k, v); } };
};

describe("eventQueue", () => {
  it("batches writes and survives a reload", () => {
    const st = memStorage();
    const q = createEventQueue({ storage: st, flushEvery: 5, setTimer: () => 1, clearTimer: () => {} });
    for (let i = 0; i < 12; i++) q.push({ id: i });
    q.flush();
    const q2 = createEventQueue({ storage: st }); // "after reload"
    expect(q2.drain().map((e) => e.id)).toEqual([...Array(12).keys()]);
    expect([...st.m.keys()].filter((k) => k.includes("chunk")).length).toBe(3); // 5+5+2, not 12 writes
  });
  it("keeps events on quota failure, retries, and never silently loses them", () => {
    const st = memStorage(60);
    const errs = [];
    const q = createEventQueue({ storage: st, flushEvery: 2, setTimer: () => 1, clearTimer: () => {}, onError: (e) => errs.push(e) });
    q.push({ id: 1, pad: "x".repeat(200) });
    q.push({ id: 2 });
    expect(errs.length).toBeGreaterThan(0);
    expect(q.stats().pending).toBe(2);
    expect(q.drain().length).toBe(2);
  });
  it("reports full instead of overwriting when the byte budget is hit", () => {
    const q = createEventQueue({ storage: memStorage(), flushEvery: 1, maxBytes: 40, setTimer: () => 1, clearTimer: () => {} });
    q.push({ id: 1, pad: "x".repeat(100) });
    expect(q.stats().full).toBe(true);
    expect(q.stats().pending).toBe(1);
  });
  it("removeWhere deletes one participant's events and keeps the others", () => {
    const st = memStorage();
    const q = createEventQueue({ storage: st, flushEvery: 3, setTimer: () => 1, clearTimer: () => {} });
    for (let i = 0; i < 6; i++) q.push({ id: i, participantId: i % 2 ? "P2" : "P1" });
    const removed = q.removeWhere((e) => e.participantId === "P1");
    expect(removed).toBe(3);
    expect(q.drain().every((e) => e.participantId === "P2")).toBe(true);
    expect(q.drain().length).toBe(3);
  });
  it("drops oldest only above maxPending and counts it", () => {
    const q = createEventQueue({ storage: null, maxPending: 3, setTimer: () => 1, clearTimer: () => {} });
    for (let i = 0; i < 5; i++) q.push({ id: i });
    expect(q.stats().dropped).toBe(2);
  });
});

const rects = Array.from({ length: 8 }, (_, i) => ({ id: `c${i}`, top: 100 + Math.floor(i / 4) * 300, left: 50 + (i % 4) * 250, width: 200, height: 250, group: i < 4 ? "audio" : "wearables" }));
const layout = computeLayout(rects);
const card = (id) => ({ aoiType: "product-card", aoiId: id });
function feedVisits(sp, seq) { // seq: [[cardId|null, fromMs, toMs]]
  for (const [id, a, b] of seq) for (let t = a; t <= b; t += 50) sp.update(id ? card(id) : null, t);
}

describe("layout", () => {
  it("assigns reading order, rows and columns", () => {
    expect(layout.count).toBe(8);
    expect(layout.byId.c0).toMatchObject({ index: 0, row: 0, col: 0 });
    expect(layout.byId.c5).toMatchObject({ index: 5, row: 1, col: 1 });
    expect(layout.cols).toBe(4);
    expect(layout.groups.sort()).toEqual(["audio", "wearables"]);
  });
});

describe("scanpath", () => {
  it("builds visits, merges short dropouts and counts serial transitions / revisits", () => {
    const sp = createScanpath({ cardType: "product-card" });
    feedVisits(sp, [["c0", 0, 400], ["c1", 450, 900], ["c2", 950, 1400], ["c1", 1450, 1900]]);
    sp.flush();
    const f = sp.features(2000, 6000, layout);
    expect(f.transitions).toBe(3);
    expect(f.serialTransitions).toBe(2);
    expect(f.backJumps).toBe(1);
    expect(f.revisits).toBe(1);
    expect(f.distinctCards).toBe(3);
  });
  it("ignores flicker onto a neighbour shorter than the grace window", () => {
    const sp = createScanpath({ cardType: "product-card" });
    feedVisits(sp, [["c0", 0, 300]]);
    sp.update(card("c1"), 350);
    feedVisits(sp, [["c0", 400, 700]]);
    sp.flush();
    expect(sp.visits().length).toBe(1);
  });
  it("familiarity grows with earlier visits (Todi activation)", () => {
    const sp = createScanpath({ cardType: "product-card" });
    feedVisits(sp, [["c2", 0, 400], ["c5", 500, 900], ["c2", 1000, 1400], ["c5", 1500, 1900]]);
    sp.flush();
    expect(sp.familiarity("c2", 20000)).toBeGreaterThan(sp.familiarity("c7", 20000));
    expect(sp.familiarity("c2", 3000)).toBeGreaterThan(sp.familiarity("c2", 60000));
  });
});

describe("strategy", () => {
  it("labels an in-order scan as serial", () => {
    const sp = createScanpath({ cardType: "product-card" });
    feedVisits(sp, [["c0", 0, 500], ["c1", 550, 1050], ["c2", 1100, 1600], ["c3", 1650, 2150]]);
    const s = estimateStrategy(sp.features(2200, 6000, layout), layout, C.strategy);
    expect(s.label).toBe("serial");
    expect(s.confidence).toBeGreaterThan(0.3);
  });
  it("labels jumping back to well-known cards as recall", () => {
    const sp = createScanpath({ cardType: "product-card" });
    feedVisits(sp, [["c5", 0, 500], ["c2", 600, 1100], ["c5", 1200, 1700], ["c2", 1800, 2300]]);
    sp.flush();
    const now = 12000;
    feedVisits(sp, [["c5", 10000, 10600], ["c2", 10700, 11300], ["c5", 11400, 12000]]);
    const s = estimateStrategy(sp.features(now, 6000, layout), layout, C.strategy);
    expect(s.label).toBe("recall");
  });
  it("labels within-group browsing as foraging", () => {
    const sp = createScanpath({ cardType: "product-card" });
    feedVisits(sp, [["c1", 0, 500], ["c3", 550, 1050], ["c0", 1100, 1600], ["c2", 1650, 2150]]);
    const s = estimateStrategy(sp.features(2200, 6000, layout), layout, C.strategy);
    expect(s.scores.foraging).toBeGreaterThan(0.3);
  });
  it("says unknown when evidence is thin instead of guessing", () => {
    const sp = createScanpath({ cardType: "product-card" });
    feedVisits(sp, [["c0", 0, 400]]);
    expect(estimateStrategy(sp.features(500, 6000, layout), layout, C.strategy).label).toBe("unknown");
  });
});

const f = (o = {}) => ({ transitions: 0, distinctCards: 1, revisits: 0, topShare: 0, topDwellMs: 0, totalDwellMs: 0, ...o });
function feedRate(it, from, to, onAOI = true) { for (let t = from; t <= to; t += 50) it.feedSample({ t, onAOI }); }

describe("intent", () => {
  it("detects focus on one card", () => {
    const it = createIntentTracker(C.intent);
    feedRate(it, 0, 4000);
    const short = f({ topShare: 0.9, topDwellMs: 2500, transitions: 0, totalDwellMs: 2800 });
    it.evaluate({ short: f(), long: f() }, 1000);
    expect(it.evaluate({ short, long: f() }, 4000).state).toBe("focus");
  });
  it("detects struggle: many transitions among few cards, no action", () => {
    const it = createIntentTracker(C.intent);
    feedRate(it, 0, 8000);
    it.evaluate({ short: f(), long: f() }, 1000);
    const long = f({ transitions: 8, distinctCards: 3, revisits: 4 });
    expect(it.evaluate({ short: f(), long }, 8000).state).toBe("struggle");
  });
  it("detects abandon only with good tracking, and never from lost tracking", () => {
    const good = createIntentTracker(C.intent);
    feedRate(good, 0, 9000, false);
    good.evaluate({ short: f(), long: f() }, 1000);
    expect(good.evaluate({ short: f(), long: f() }, 9000).state).toBe("abandon");
    const poor = createIntentTracker(C.intent);
    poor.setQuality("poor");
    feedRate(poor, 0, 9000, false);
    expect(poor.evaluate({ short: f(), long: f() }, 9000).state).toBe("unknown");
    const lost = createIntentTracker(C.intent); // no samples at all = tracker died, not abandon
    expect(lost.evaluate({ short: f(), long: f() }, 9000).state).toBe("unknown");
  });
  it("does not flicker out of a state before the minimum duration", () => {
    const it = createIntentTracker(C.intent);
    feedRate(it, 0, 6000);
    it.evaluate({ short: f(), long: f() }, 500);
    const focus = f({ topShare: 0.9, topDwellMs: 2500, totalDwellMs: 2800 });
    expect(it.evaluate({ short: focus, long: f() }, 3000).state).toBe("focus");
    expect(it.evaluate({ short: f(), long: f() }, 3300).state).toBe("focus"); // only 300ms later
  });
});

describe("stage", () => {
  it("advances with UI events and is conservative after checkout", () => {
    const s = createStageTracker({ windowMs: 60000 });
    expect(s.current(0)).toBe("browsing");
    s.note("filter_change", 1000);
    expect(s.current(2000)).toBe("refining");
    s.note("add_to_cart", 3000);
    s.note("checkout_start", 4000);
    expect(s.current(5000)).toBe("committing");
    expect(s.current(70000)).toBe("browsing");
  });
});

describe("costModel", () => {
  const args = (o) => ({ cumulativeDwellMs: 2500, distancePx: 300, widthPx: 200, strategyScores: { serial: 0.8, foraging: 0.05, recall: 0.15 }, intentState: "focus", ...o });
  it("predicted benefit grows with evidence (dwell)", () => {
    expect(predictDelta(args({ cumulativeDwellMs: 3000 }), C.cost).deltaMin).toBeGreaterThan(predictDelta(args({ cumulativeDwellMs: 800 }), C.cost).deltaMin);
  });
  it("recall users are hurt more than serial users", () => {
    const r = predictDelta(args({ strategyScores: { serial: 0, foraging: 0, recall: 1 } }), C.cost);
    const s = predictDelta(args({ strategyScores: { serial: 1, foraging: 0, recall: 0 } }), C.cost);
    expect(r.deltaMin).toBeLessThan(s.deltaMin);
  });
  it("uses the minimum over PLAUSIBLE strategies only", () => {
    const only = predictDelta(args({ strategyScores: { serial: 0.9, foraging: 0.05, recall: 0.05 } }), C.cost);
    const both = predictDelta(args({ strategyScores: { serial: 0.6, foraging: 0.05, recall: 0.35 } }), C.cost);
    expect(both.deltaMin).toBeLessThan(only.deltaMin);
  });
  it("farther cards cost more to reach manually (Fitts)", () => {
    expect(predictDelta(args({ distancePx: 900 }), C.cost).tPoint).toBeGreaterThan(predictDelta(args({ distancePx: 50 }), C.cost).tPoint);
  });
});

describe("gate", () => {
  const ok = { t: 10000, cardId: "c3", mode: "adaptive", quality: "ok", stage: "browsing", intent: "focus", fixationMs: 1500, cumulativeMs: 2500,
    strategy: { label: "serial", confidence: 0.7 }, cost: { deltaMin: 1.0, pWantsDetails: 0.6 }, pointer: {} };
  const mk = () => createGate(C.gate, C.stage);
  it("fires only when every threshold passes and reports the checks", () => {
    const d = mk().evaluate(ok);
    expect(d.action).toBe("reveal");
    expect(d.reason).toBe("ok");
    expect(Object.values(d.passed).every(Boolean)).toBe(true);
    expect(d.thresholds.fixationMs).toBe(C.gate.fixationMs);
  });
  it.each([
    ["static_mode", { mode: "static" }],
    ["quality", { quality: "poor" }],
    ["stage", { stage: "committing" }],
    ["intent", { intent: "abandon" }],
    ["fixation", { fixationMs: 400, cumulativeMs: 500 }],
    ["strategy", { strategy: { label: "recall", confidence: 0.9 }, fixationMs: 1000 }], // below the stare path
    ["delta", { cost: { deltaMin: 0.1 } }],
    ["near_cta", { pointer: { nearCTA: true } }],
    ["pointer_moving", { pointer: { moving: true } }],
  ])("blocks with reason %s", (reason, patch) => {
    const d = mk().evaluate({ ...ok, ...patch });
    expect(d.action).toBe("none");
    expect(d.reason).toBe(reason);
  });
  it("one card at a time, then cooldown", () => {
    const g = mk();
    g.noteReveal("c3", 10000);
    expect(g.evaluate({ ...ok, cardId: "c4" }).reason).toBe("other_card_open");
    g.noteClose("c3", 15000, "timeout");
    expect(g.evaluate({ ...ok, cardId: "c4", t: 16000 }).reason).toBe("cooldown");
    expect(g.evaluate({ ...ok, cardId: "c4", t: 18000 }).action).toBe("reveal");
  });
  it("flags a quick glance-away as a false trigger and suppresses that card", () => {
    const g = mk();
    g.noteReveal("c3", 10000);
    expect(g.noteClose("c3", 11500, "glance_away").falseTrigger).toBe(true);
    expect(g.evaluate({ ...ok, t: 20000 }).reason).toBe("suppressed");
    expect(g.stats().falseTriggers).toBe(1);
  });
  it("suppresses a dismissed card for longer", () => {
    const g = mk();
    g.noteReveal("c3", 10000);
    g.noteClose("c3", 14000, "user_dismiss");
    expect(g.evaluate({ ...ok, t: 50000 }).reason).toBe("suppressed");
    expect(g.evaluate({ ...ok, t: 80000 }).action).toBe("reveal");
  });
});

describe("studyMode", () => {
  it("keeps groups balanced for every prefix of participants", () => {
    let a = 0, s = 0;
    for (let n = 1; n <= 15; n++) { modeForParticipant(n) === "adaptive" ? a++ : s++; expect(Math.abs(a - s)).toBeLessThanOrEqual(1); }
  });
  it("first assignment wins; URL override only at setup when allowed", () => {
    const st = memStorage();
    expect(assignStudyMode({ participantNumber: 1, storage: st, urlMode: "static", allowOverride: false })).toBe(modeForParticipant(1));
    const first = st.getItem("zia:studyMode");
    expect(assignStudyMode({ participantNumber: 2, storage: st, urlMode: first === "static" ? "adaptive" : "static", allowOverride: true })).toBe(first);
  });
});

describe("contracts", () => {
  it("rejects events missing required fields", () => {
    expect(validateEvent({ type: "gate" }).ok).toBe(false);
  });
});
