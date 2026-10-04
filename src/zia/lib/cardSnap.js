// Card-level gaze targeting for a ±40–60 px webcam tracker. Two well-known fixes for AOI hit-testing with noisy gaze:
//  1. Expanded AOIs (Holmqvist et al. 2011; Orquin, Ashby & Clarke 2016): a point in the gutter between cards, within
//     `marginPx` of a card, belongs to the nearest card instead of to "nothing".
//  2. Hysteresis / "sticky" targets (as in gaze-pointing UIs, e.g. Feit et al. 2017): the current card keeps the
//     gaze while the point stays within `stickyPx` outside its edge; switching needs the point to be clearly inside
//     the next card (≥ `enterPx` from its edge) or to stay on it for `switchMs`.
// Pure: rects are viewport rectangles { id, left, top, right, bottom }.

const outside = (x, y, r) => Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
const inside = (x, y, r) => Math.min(x - r.left, r.right - x, y - r.top, r.bottom - y); // > 0 inside, depth in px

export function createCardSnapper({ marginPx = 48, stickyPx = 36, enterPx = 24, switchMs = 150 } = {}) {
  let current = null; // card id
  let pending = null; // { id, since }
  return {
    /**
     * @param p { x, y, t }  stabilised gaze point (viewport)
     * @param rawId  card id directly under the point (or null)
     * @param otherAOI  true when the point is on a different, explicit AOI (filter, search bar…): that wins
     * @param cards  [{ id, left, top, right, bottom }]
     * @returns card id or null
     */
    step(p, rawId, otherAOI, cards) {
      const byId = (id) => cards.find((c) => c.id === id);
      if (otherAOI) { current = null; pending = null; return null; }
      // candidate: the card under the point, else the nearest card within the margin
      let cand = rawId;
      if (!cand) {
        let best = null, bestD = marginPx;
        for (const c of cards) { const d = outside(p.x, p.y, c); if (d <= bestD) { best = c.id; bestD = d; } }
        cand = best;
      }
      const cur = current && byId(current);
      if (cur && outside(p.x, p.y, cur) <= stickyPx && cand !== current) {
        // still near the current card: switch only when clearly inside the new one, or after switchMs on it
        const next = cand && byId(cand);
        if (!next || inside(p.x, p.y, next) < enterPx) {
          if (cand && pending?.id === cand && p.t - pending.since >= switchMs) { current = cand; pending = null; return current; }
          if (cand && pending?.id !== cand) pending = { id: cand, since: p.t };
          if (!cand) pending = null;
          return current;
        }
      }
      pending = null;
      current = cand ?? null;
      return current;
    },
    reset() { current = null; pending = null; },
  };
}
