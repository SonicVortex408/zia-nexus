import { describe, expect, it } from "vitest";
import { priceHistory } from "../priceHistory";

const p = (id, price) => ({ id, price });

describe("priceHistory (simulated, deterministic)", () => {
  it("is identical for every participant and ends at the catalog price", () => {
    const a = priceHistory(p("elevate-laptop-stand", 89), 0);
    const b = priceHistory(p("elevate-laptop-stand", 89), 0);
    expect(a).toEqual(b);
    expect(a.points).toHaveLength(26);
    expect(a.points.at(-1).price).toBe(89);
  });
  it("summary stats agree with the series", () => {
    for (const id of ["a", "b", "c", "d", "e", "f"]) {
      const h = priceHistory(p(id, 120), 0);
      const xs = h.points.map((x) => x.price);
      expect(h.low).toBe(Math.min(...xs));
      expect(h.high).toBe(Math.max(...xs));
      expect(h.atLow).toBe(120 <= h.low);
      expect(xs.every((x) => x > 0)).toBe(true);
    }
  });
});
