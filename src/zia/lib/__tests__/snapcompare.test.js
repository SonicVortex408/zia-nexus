import { describe, expect, it } from "vitest";
import { createComparisonDetector } from "../comparison.js";
import { createCardSnapper } from "../cardSnap.js";
import { LOGIC_CONFIG as C, GAZE_CONFIG } from "../config.js";
import { computeLayout } from "../layout.js";
import { replay } from "../replay.js";

const v = (id, start, ms = 500) => ({ aoiId: id, start, end: start + ms });
const feed = (d, ids, step = 700) => ids.map((id, i) => d.push(v(id, i * step)));

describe("comparison of 2–4 cards in the same sequence", () => {
  it("fires on A→B→C→A→B→C (3 cards), in looking order", () => {
    const r = feed(createComparisonDetector(C.comparison), ["a", "b", "c", "a", "b", "c"]);
    expect(r.slice(0, 5).every((x) => x === null)).toBe(true);
    expect(r[5]).toMatchObject({ ids: ["a", "b", "c"], switches: 5, pattern: "sequence" });
  });
  it("fires on four cards looked at twice in order", () => {
    const r = feed(createComparisonDetector(C.comparison), ["a", "b", "c", "d", "a", "b", "c", "d"]);
    expect(r[7]).toMatchObject({ ids: ["a", "b", "c", "d"], pattern: "sequence" });
  });
  it("ignores a single stray glance inside the sequence", () => {
    const r = feed(createComparisonDetector(C.comparison), ["a", "b", "x", "c", "a", "b", "c", "a"], 600);
    expect(r.find(Boolean).ids).toEqual(["a", "b", "c"]);
  });
  it("one-off looks before the comparison don't block it", () => {
    const r = feed(createComparisonDetector(C.comparison), ["d", "e", "a", "b", "a", "b"]);
    expect(r[5]).toMatchObject({ ids: ["a", "b"], pattern: "back_and_forth" });
  });
  it("does not fire before every card has been looked at again", () => {
    const r = feed(createComparisonDetector(C.comparison), ["a", "b", "c", "a", "b"]);
    // a and b alone: a→b→a→b is not there yet (c in between) → only 2 switches between them
    expect(r.every((x) => x === null)).toBe(true);
  });
  it("engine grows an open A,B suggestion to A,B,C instead of waiting out the cooldown", () => {
    const S = [];
    let t = 0;
    for (const id of ["c0", "c1", "c0", "c1", "c2", "c0", "c1", "c2", "c0"]) for (let k = 0; k < 14; k++) S.push({ t: (t += 50), x: 300, y: 300, hit: { aoiType: "product-card", aoiId: id } });
    const layout = computeLayout(Array.from({ length: 8 }, (_, i) => ({ id: `c${i}`, top: 100 + Math.floor(i / 4) * 300, left: 50 + (i % 4) * 250, width: 200, height: 250 })));
    const { events } = replay({ mode: "adaptive", layout, samples: S });
    const a = events.filter((e) => e.type === "assist" && e.reason === "comparison");
    expect(a.length).toBe(2);
    expect(new Set(a[1].ids)).toEqual(new Set(["c0", "c1", "c2"]));
  });
});

describe("card snapping", () => {
  const cards = [{ id: "a", left: 0, top: 0, right: 200, bottom: 300 }, { id: "b", left: 224, top: 0, right: 424, bottom: 300 }];
  it("a point in the gutter or just off-screen belongs to the nearest card", () => {
    const s = createCardSnapper(GAZE_CONFIG.cardSnap);
    expect(s.step({ x: 206, y: 150, t: 0 }, null, false, cards)).toBe("a");
    const s2 = createCardSnapper(GAZE_CONFIG.cardSnap);
    expect(s2.step({ x: 460, y: 150, t: 0 }, null, false, cards)).toBe("b"); // 36 px past the right edge
    expect(createCardSnapper(GAZE_CONFIG.cardSnap).step({ x: 600, y: 150, t: 0 }, null, false, cards)).toBeNull();
  });
  it("noise across the edge does not flip the target; a clear move does", () => {
    const s = createCardSnapper(GAZE_CONFIG.cardSnap);
    expect(s.step({ x: 150, y: 150, t: 0 }, "a", false, cards)).toBe("a");
    expect(s.step({ x: 230, y: 150, t: 50 }, "b", false, cards)).toBe("a"); // 6 px into b: jitter
    expect(s.step({ x: 190, y: 150, t: 100 }, "a", false, cards)).toBe("a");
    expect(s.step({ x: 300, y: 150, t: 150 }, "b", false, cards)).toBe("b"); // well inside b
  });
  it("staying just inside the next card switches after switchMs", () => {
    const s = createCardSnapper(GAZE_CONFIG.cardSnap);
    s.step({ x: 150, y: 150, t: 0 }, "a", false, cards);
    expect(s.step({ x: 232, y: 150, t: 50 }, "b", false, cards)).toBe("a");
    expect(s.step({ x: 232, y: 150, t: 250 }, "b", false, cards)).toBe("b");
  });
  it("an explicit non-card AOI wins", () => {
    const s = createCardSnapper(GAZE_CONFIG.cardSnap);
    s.step({ x: 150, y: 150, t: 0 }, "a", false, cards);
    expect(s.step({ x: 190, y: 150, t: 50 }, null, true, cards)).toBeNull();
  });
});
