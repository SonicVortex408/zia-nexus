// Comparison detector: the A → B → A pattern. When the gaze keeps alternating between the same 2–3 product cards,
// the shopper is comparing them (a decision-paralysis signal that appears seconds before the broader 'struggle'
// state). Pure: feed closed card visits ({ aoiId, start, end }) in order.
export function createComparisonDetector({ windowMs = 8000, minVisitMs = 250, minSwitches = 3, maxCards = 3 } = {}) {
  let visits = [];
  return {
    /** Returns { ids, switches } when a comparison is detected, else null. */
    push(v) {
      if (!v || v.end - v.start < minVisitMs) return null;
      visits.push({ id: v.aoiId, start: v.start, end: v.end });
      visits = visits.filter((x) => v.end - x.end <= windowMs);
      // collapse consecutive repeats (grace-merged visits on the same card)
      const seq = visits.reduce((a, x) => (a.length && a[a.length - 1] === x.id ? a : [...a, x.id]), []);
      // the trailing run that stays within ≤ maxCards distinct cards
      let i = seq.length;
      const set = new Set();
      while (i > 0 && (set.has(seq[i - 1]) || set.size < maxCards)) set.add(seq[--i]);
      const run = seq.slice(i);
      const distinct = [...new Set(run)];
      const switches = run.length - 1;
      const revisited = distinct.filter((id) => run.indexOf(id) !== run.lastIndexOf(id)).length;
      if (distinct.length >= 2 && switches >= minSwitches && revisited >= 1) {
        // order by total dwell inside the window (most-looked-at first)
        const dwell = (id) => visits.filter((x) => x.id === id).reduce((s, x) => s + x.end - x.start, 0);
        return { ids: distinct.sort((a, b) => dwell(b) - dwell(a)), switches };
      }
      return null;
    },
    reset() { visits = []; },
  };
}
