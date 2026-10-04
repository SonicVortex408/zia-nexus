import { describe, it, expect } from "vitest";
import { createHesitationTracker } from "../hesitation.js";
import { replay } from "../replay.js";
import { computeLayout } from "../layout.js";
import { LOGIC_CONFIG as C } from "../config.js";

const H = C.hesitation;
const dwell = (kind, aoiType, t, dwellMs) => ({ type: "dwell", kind, aoiType, aoiId: aoiType, t, dwellMs });

describe("checkout hesitation", () => {
  it("fires once when the gaze keeps returning to the total/checkout without acting", () => {
    const h = createHesitationTracker(H, 0);
    h.feed(dwell("confirmed", "cart-summary", 1350, 350));
    h.feed(dwell("end", "cart-summary", 2500, 1500));
    expect(h.evaluate(2600).trigger).toBe(false);
    h.feed(dwell("confirmed", "checkout-cta", 3350, 350));
    const r = h.evaluate(3000 + H.gazeMs);
    expect(r.trigger).toBe(true);
    expect(r.reason).toBe("gaze_without_action");
    expect(h.evaluate(20000).trigger).toBe(false); // only once
  });
  it("ignores dwell elsewhere; fires on inactivity instead; an action resets the idle clock", () => {
    const h = createHesitationTracker(H, 0);
    h.feed(dwell("end", "product-card", 5000, 5000));
    h.feed({ type: "ui", action: "add_to_cart", t: 10000 });
    expect(h.evaluate(10000 + H.idleMs - 1).trigger).toBe(false);
    const r = h.evaluate(10000 + H.idleMs);
    expect(r).toMatchObject({ trigger: true, reason: "idle" });
  });
});

describe("engine compare assist (decision paralysis)", () => {
  const rects = Array.from({ length: 8 }, (_, i) => ({ id: `c${i}`, top: 100 + Math.floor(i / 4) * 300, left: 50 + (i % 4) * 250, width: 200, height: 250 }));
  const layout = computeLayout(rects);
  // bounce between three cards (revisits, many transitions, no clicks) → struggle
  const samples = [];
  for (let t = 0, k = 0; t < 12000; t += 50) {
    if (t % 600 === 0) k++;
    samples.push({ t, x: 300, y: 300, hit: { aoiType: "product-card", aoiId: ["c0", "c1", "c2"][k % 3] } });
  }
  it("on struggle, suggests comparing the cards the gaze bounces between (adaptive: applied)", () => {
    const { events } = replay({ mode: "adaptive", layout, samples });
    const a = events.filter((e) => e.type === "assist");
    expect(a.length).toBe(1); // cooldown: once
    expect(a[0].kind).toBe("compare");
    expect(new Set(a[0].ids)).toEqual(new Set(["c0", "c1", "c2"]));
    expect(a[0].applied).toBe(true);
  });
  it("static arm logs the same suggestion as a counterfactual, never applied", () => {
    const { events } = replay({ mode: "static", layout, samples });
    const a = events.filter((e) => e.type === "assist");
    expect(a.length).toBe(1);
    expect(a[0].applied).toBe(false);
  });
});
