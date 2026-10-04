// Comparison detector. When the gaze keeps going back and forth between the same 2–4 product cards (A→B→A→B, or the
// same sequence A→B→C→A→B→C), the shopper is comparing them: a decision-paralysis signal that appears seconds
// before the broader 'struggle' state. Pure: feed closed card visits ({ aoiId, start, end }) in order.
//
// Rule: in the recent run of visits, every compared card is visited at least twice (single glances at other cards are
// ignored as strays), and the number of switches between them is at least max(minSwitches, 2k − 1) for k cards, i.e.
// the whole set was looked at, then looked at again.
export function createComparisonDetector({ windowMs = 14000, minVisitMs = 250, minSwitches = 3, maxCards = 4 } = {}) {
  let visits = [];
  const collapse = (ids) => ids.reduce((a, id) => (a.length && a[a.length - 1] === id ? a : [...a, id]), []);
  return {
    /** Returns { ids, switches, pattern } when a comparison is detected, else null. ids are in looking order. */
    push(v) {
      if (!v || v.end - v.start < minVisitMs) return null;
      visits.push({ id: v.aoiId, start: v.start, end: v.end });
      visits = visits.filter((x) => v.end - x.end <= windowMs);
      const seq = collapse(visits.map((x) => x.id));
      // trailing run spanning ≤ maxCards + 1 distinct cards (room for one stray glance)
      let i = seq.length;
      const set = new Set();
      while (i > 0 && (set.has(seq[i - 1]) || set.size < maxCards + 1)) set.add(seq[--i]);
      let run = seq.slice(i);
      const count = (id) => run.filter((x) => x === id).length;
      // one-off looks before the comparison started are not part of it
      while (run.length && count(run[0]) === 1) run = run.slice(1);
      const dwell = (id) => visits.filter((x) => x.id === id).reduce((s, x) => s + x.end - x.start, 0);
      let keep = [...new Set(run)].filter((id) => count(id) >= 2);
      if (keep.length > maxCards) keep = keep.sort((a, b) => dwell(b) - dwell(a)).slice(0, maxCards);
      if (keep.length < 2) return null;
      const k = keep.length;
      // every look away to a non-compared card inside the run costs its two switches: removing it must never
      // manufacture an alternation (A→B→C→A→B is not yet "A vs B", nor a full A,B,C pass)
      const strays = run.filter((id) => !keep.includes(id)).length;
      const switches = run.length - 1;
      if (switches < Math.max(minSwitches, 2 * k - 1) + 2 * strays) return null;
      const core = collapse(run.filter((id) => keep.includes(id)));
      // looking order: first appearance in the run
      const ids = [...new Set(core)];
      const cyclic = k > 2 && core.every((id, j) => id === ids[j % k]);
      return { ids, switches: core.length - 1, pattern: k === 2 ? "back_and_forth" : cyclic ? "sequence" : "revisits" };
    },
    reset() { visits = []; },
  };
}
