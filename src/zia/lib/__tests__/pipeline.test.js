import { describe, it, expect } from "vitest";
import { Kalman1D, GazeSmoother } from "../kalman.js";
import { createDwellTracker } from "../dwell.js";

// deterministic noise so tests are stable
const rng = (seed) => () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
const std = (a) => {
  const m = a.reduce((x, y) => x + y, 0) / a.length;
  return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / a.length);
};
const A = { aoiType: "product-card", aoiId: "product-1" };
const B = { aoiType: "product-card", aoiId: "product-2" };
const feed = (tr, hit, from, to, stepMs = 50) => {
  const out = [];
  for (let t = from; t <= to; t += stepMs) out.push(...tr.step(hit, t));
  return out;
};

describe("Kalman1D", () => {
  it("reduces jitter on a stationary target", () => {
    const rand = rng(7);
    const k = new Kalman1D({ q: 2e4, r: 2500 });
    const raw = [], out = [];
    for (let i = 0; i < 300; i++) {
      const z = 500 + (rand() - 0.5) * 140;
      raw.push(z);
      out.push(k.update(z, i * 33));
    }
    const ratio = std(out.slice(100)) / std(raw.slice(100));
    console.log("jitter ratio (lower = smoother):", ratio.toFixed(2));
    expect(ratio).toBeLessThan(0.7);
    expect(Math.abs(out[299] - 500)).toBeLessThan(40);
  });
});

describe("GazeSmoother", () => {
  it("ignores a single blink spike", () => {
    const s = new GazeSmoother({ q: 2e4, r: 2500 });
    let p;
    for (let i = 0; i < 20; i++) p = s.update(500, 500, i * 33);
    p = s.update(1500, 500, 20 * 33);
    expect(Math.abs(p.x - 500)).toBeLessThan(20);
    p = s.update(500, 500, 21 * 33);
    expect(Math.abs(p.x - 500)).toBeLessThan(20);
  });
  it("accepts a sustained jump (real saccade)", () => {
    const s = new GazeSmoother({ q: 2e4, r: 2500 });
    let p;
    for (let i = 0; i < 20; i++) p = s.update(500, 500, i * 33);
    for (let i = 20; i < 23; i++) p = s.update(1000, 500, i * 33);
    expect(Math.abs(p.x - 1000)).toBeLessThan(5);
  });
});

describe("dwell tracker", () => {
  const mk = () => createDwellTracker({ thresholdMs: 350, graceMs: 120 });

  it("does not confirm before the threshold", () => {
    expect(feed(mk(), A, 0, 300)).toEqual([]);
  });
  it("confirms at the threshold", () => {
    const ev = feed(mk(), A, 0, 350);
    expect(ev).toHaveLength(1);
    expect(ev[0]).toMatchObject({ type: "DWELL_CONFIRMED", target: A, dwellMs: 350 });
  });
  it("survives a short dropout inside the grace window", () => {
    const tr = mk();
    let ev = feed(tr, A, 0, 200);
    ev.push(...tr.step(null, 250));
    ev.push(...feed(tr, A, 300, 350));
    expect(ev.filter((e) => e.type === "DWELL_CONFIRMED")).toHaveLength(1);
  });
  it("resets after a long dropout", () => {
    const tr = mk();
    feed(tr, A, 0, 100);
    [150, 200, 250].forEach((t) => tr.step(null, t));
    expect(feed(tr, A, 300, 600)).toEqual([]);
    expect(feed(tr, A, 650, 650)[0]).toMatchObject({ type: "DWELL_CONFIRMED", dwellMs: 350 });
  });
  it("ends A and starts B without losing B's start time", () => {
    const tr = mk();
    const evA = feed(tr, A, 0, 400);
    expect(evA[0].type).toBe("DWELL_CONFIRMED");
    const evB = feed(tr, B, 450, 800);
    expect(evB[0]).toMatchObject({ type: "DWELL_END", target: A, dwellMs: 400 });
    expect(evB[1]).toMatchObject({ type: "DWELL_CONFIRMED", target: B, dwellMs: 350 });
  });
  it("ignores a one-sample flicker onto a neighbour", () => {
    const tr = mk();
    let ev = feed(tr, A, 0, 200);
    ev.push(...tr.step(B, 250));
    ev.push(...feed(tr, A, 300, 350));
    expect(ev.filter((e) => e.type === "DWELL_CONFIRMED" && e.target.aoiId === "product-1")).toHaveLength(1);
    expect(ev.some((e) => e.target?.aoiId === "product-2")).toBe(false);
  });
  it("closes a dwell when samples stop (heartbeat) and on flush", () => {
    const tr = mk();
    feed(tr, A, 0, 400);
    expect(tr.step(null, 450)).toEqual([]);
    expect(tr.step(null, 530)[0]).toMatchObject({ type: "DWELL_END", dwellMs: 400 });
    const tr2 = mk();
    feed(tr2, A, 0, 400);
    expect(tr2.flush()[0]).toMatchObject({ type: "DWELL_END", dwellMs: 400 });
  });
});
