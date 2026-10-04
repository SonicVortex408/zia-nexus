import { describe, it, expect } from "vitest";
import { replay } from "../replay.js";
import { createEngine } from "../engine.js";
import { createAdaptiveStore } from "../adaptiveStore.js";
import { computeLayout } from "../layout.js";
import { summarize, labelGateDecisions, packageCorpus } from "../corpus.js";

const rects = Array.from({ length: 8 }, (_, i) => ({ id: `c${i}`, top: 100 + Math.floor(i / 4) * 300, left: 50 + (i % 4) * 250, width: 200, height: 250 }));
const layout = computeLayout(rects);
const on = (id) => ({ aoiType: "product-card", aoiId: id });
const details = (id) => ({ aoiType: "product-details", aoiId: `${id}-details` });

// build samples at 20 Hz from [[hit|null, fromMs, toMs]]
function samples(seq) {
  const out = [];
  for (const [hit, a, b] of seq) for (let t = a; t < b; t += 50) out.push({ t, x: 300, y: 300, hit });
  return out;
}
const scanThenDwell = (dwellEnd) => samples([[on("c0"), 0, 500], [on("c1"), 500, 1000], [on("c2"), 1000, 1500], [on("c3"), 1500, dwellEnd]]);
const of = (events, type) => events.filter((e) => e.type === type);

describe("engine — end to end (replayed, no DOM/webcam)", () => {
  it("adaptive arm: in-order scan then sustained dwell → exactly one reveal, with every check logged", () => {
    const { events, snapshot } = replay({ mode: "adaptive", layout, samples: scanThenDwell(6000) });
    const reveals = of(events, "gate").filter((g) => g.action === "reveal");
    expect(reveals.length).toBe(1);
    expect(reveals[0].cardId).toBe("c3");
    expect(reveals[0].reason).toBe("ok");
    expect(reveals[0].inputs.strategy).toBe("serial");
    expect(reveals[0].t).toBeGreaterThan(2500); // not on the first 350ms fixation
    expect(of(events, "ui").some((u) => u.action === "expand" && u.aoiId === "c3")).toBe(true);
    expect(snapshot.gate.reveals).toBe(1);
    // the gate explains earlier non-firing too
    expect(of(events, "gate").some((g) => g.action === "none" && ["fixation", "intent", "strategy", "delta"].includes(g.reason))).toBe(true);
  });

  it("does not reveal on a brief glance (Midas touch): a 500ms fixation never fires", () => {
    const { events } = replay({ mode: "adaptive", layout, samples: samples([[on("c0"), 0, 500], [on("c1"), 500, 1000], [on("c2"), 1000, 1500], [null, 1500, 5000]]) });
    expect(of(events, "gate").filter((g) => g.action === "reveal").length).toBe(0);
  });

  it("gaze on the revealed panel keeps the card open; looking away then closes it", () => {
    const seq = [...scanThenDwell(4600).map((s) => s), ...samples([[details("c3"), 4600, 6000]]), ...samples([[null, 6000, 8000]])];
    const { events, adaptive } = replay({ mode: "adaptive", layout, samples: seq });
    const close = of(events, "ui").find((u) => u.action === "collapse" || u.action === "revert");
    expect(close.closeReason).toBe("glance_away");
    expect(close.action).toBe(close.openMs < 3000 ? "revert" : "collapse");
    expect(close.t).toBeGreaterThan(6500); // stayed open while gaze was on the panel
    expect(adaptive.openCardId()).toBe(null);
    const sum = summarize(events);
    expect(sum.reveals).toBe(1);
    expect(labelGateDecisions(events)[0].label).toBeDefined();
  });

  it("a reveal the user immediately looks away from is a false trigger → 'revert', and that card is suppressed", () => {
    const base = replay({ mode: "adaptive", layout, samples: scanThenDwell(6000) }).events;
    const revealT = Math.ceil(of(base, "gate").find((g) => g.action === "reveal").t);
    const seq = [...scanThenDwell(revealT + 50), ...samples([[null, revealT + 50, revealT + 2000]]), ...samples([[on("c3"), revealT + 2000, revealT + 7000]])];
    const { events } = replay({ mode: "adaptive", layout, samples: seq });
    const rev = of(events, "ui").find((u) => u.action === "revert");
    expect(rev.closeReason).toBe("glance_away");
    expect(rev.falseTrigger).toBe(true);
    expect(rev.openMs).toBeLessThan(3000);
    expect(summarize(events).falseTriggerRate).toBe(1);
    expect(of(events, "gate").filter((g) => g.action === "reveal").length).toBe(1); // suppressed on return
  });

  it("a card viewed long enough before the user leaves is NOT a false trigger", () => {
    const seq = [...scanThenDwell(6000), ...samples([[null, 6000, 12000]])];
    const { events } = replay({ mode: "adaptive", layout, samples: seq });
    const close = of(events, "ui").find((u) => u.action === "collapse" || u.action === "revert");
    expect(close.falseTrigger).toBe(close.openMs < 3000);
  });

  it("static arm: nothing is applied, but the counterfactual is logged", () => {
    const { events, adaptive } = replay({ mode: "static", layout, samples: scanThenDwell(6000) });
    expect(of(events, "ui").filter((u) => ["expand", "collapse", "revert"].includes(u.action)).length).toBe(0);
    expect(adaptive.openCardId()).toBe(null);
    const g = of(events, "gate");
    expect(g.every((x) => x.action === "none")).toBe(true);
    expect(g.some((x) => x.wouldReveal)).toBe(true);
    expect(summarize(events).wouldHaveRevealed).toBeGreaterThan(0);
  });

  it("checkout stage blocks all adaptation", () => {
    const { events } = replay({ mode: "adaptive", layout, samples: scanThenDwell(6000), ui: [{ t: 1200, type: "checkout_start" }] });
    expect(of(events, "gate").filter((g) => g.action === "reveal").length).toBe(0);
    expect(of(events, "gate").some((g) => g.reason === "stage")).toBe(true);
  });

  it("a pointer travelling toward the cart blocks the morph", () => {
    const pointer = Array.from({ length: 120 }, (_, i) => ({ t: 1500 + i * 30, x: 300 + i * 40, y: 300 }));
    const { events } = replay({ mode: "adaptive", layout, ctaRects: [{ left: 2000, top: 280, width: 200, height: 60 }], samples: scanThenDwell(5000), pointer });
    expect(of(events, "gate").filter((g) => g.action === "reveal").length).toBe(0);
    expect(of(events, "gate").some((g) => ["pointer_moving", "near_cta"].includes(g.reason))).toBe(true);
  });

  it("user dismissing the panel suppresses that card for a long time", () => {
    const seq = scanThenDwell(9000);
    const { events } = replay({ mode: "adaptive", layout, samples: seq, ui: [{ t: 5200, type: "details_dismiss", cardId: "c3" }] });
    expect(of(events, "ui").find((u) => u.action === "revert").closeReason).toBe("user_dismiss");
    const reveals = of(events, "gate").filter((g) => g.action === "reveal");
    expect(reveals.length).toBe(1); // not reopened while the user keeps staring
    expect(of(events, "gate").some((g) => g.reason === "suppressed")).toBe(true);
  });

  it("keeps the last known strategy while the user stares (does not drop to unknown when the scan leaves the window)", () => {
    const { events } = replay({ mode: "adaptive", layout, samples: scanThenDwell(12000) });
    const late = of(events, "gate").filter((g) => g.t > 8000);
    expect(late.every((g) => g.inputs.strategy !== "unknown")).toBe(true);
  });

  it("stare path: one long continuous look reveals even with no known strategy; a short look never does", () => {
    const cold = replay({ mode: "adaptive", layout, samples: samples([[on("c3"), 0, 9000]]) }).events;
    const reveals = of(cold, "gate").filter((g) => g.action === "reveal");
    expect(reveals.length).toBe(1);
    expect(reveals[0].inputs.strategy).toBe("unknown");
    expect(reveals[0].inputs.fixationMs).toBeGreaterThanOrEqual(1500);
    const glance = replay({ mode: "adaptive", layout, samples: samples([[on("c3"), 0, 1200], [null, 1200, 4000]]) }).events;
    expect(of(glance, "gate").filter((g) => g.action === "reveal").length).toBe(0);
  });

  it("emits the full event vocabulary and the export contains no demo data by default", () => {
    const { events } = replay({ mode: "adaptive", layout, samples: scanThenDwell(6000) });
    const types = new Set(events.map((e) => e.type));
    for (const t of ["gaze", "aoi_visit", "dwell", "strategy", "intent", "gate", "ui"]) expect(types.has(t)).toBe(true);
    const pack = packageCorpus([{ demo: true, type: "gaze" }, { demo: false, type: "gaze" }]);
    expect(pack.events.length).toBe(1);
  });

  it("replay is deterministic", () => {
    const a = replay({ mode: "adaptive", layout, samples: scanThenDwell(6000) }).events;
    const b = replay({ mode: "adaptive", layout, samples: scanThenDwell(6000) }).events;
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });

  it("live heartbeat ticks interleaved with fresh samples do not break card transitions (browser timing)", () => {
    // useZiaEngine ticks every 100ms while samples arrive at ~15–30Hz; the tick must not act as a 'no target' sample
    const adaptive = createAdaptiveStore();
    const events = [];
    const engine = createEngine({ emit: (type, p, t) => events.push({ type, t, ...p }), adaptive, mode: "adaptive" });
    engine.setLayout(layout);
    let nextTick = 0;
    const seq = [["c0", 0, 500], ["c1", 500, 1000], ["c2", 1000, 1500], ["c3", 1500, 6000]];
    for (const [id, a, b] of seq)
      for (let t = a; t < b; t += 66) {
        while (nextTick <= t) engine.tick((nextTick += 100) - 1);
        engine.onSample({ t, x: 300, y: 300, hit: on(id) });
      }
    expect(of(events, "aoi_visit").map((v) => v.aoiId)).toEqual(["c0", "c1", "c2"]);
    expect(adaptive.openCardId()).toBe("c3");
    // and when samples really stop, the tick still closes the visit and retracts the panel
    for (let t = 6000; t <= 9000; t += 100) engine.tick(t);
    expect(of(events, "aoi_visit").map((v) => v.aoiId)).toContain("c3");
    expect(adaptive.openCardId()).toBeNull();
  });
});
