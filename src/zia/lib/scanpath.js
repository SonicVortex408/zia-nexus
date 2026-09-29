// Turns per-sample AOI hits into an ordered visit sequence and windowed scanpath features.
// Pure: only the timestamps you pass in are used.
export function createScanpath({ minVisitMs = 100, graceMs = 120, maxVisits = 500, cardType = "product-card" } = {}) {
  let cur = null;
  let pending = null;
  const visits = [];
  const keyOf = (h) => (h ? `${h.aoiType}:${h.aoiId}` : null);

  function closeCur(end, out) {
    if (!cur) return;
    const v = { aoiType: cur.aoiType, aoiId: cur.aoiId, start: cur.start, end, dwellMs: end - cur.start };
    cur = null;
    if (v.dwellMs >= minVisitMs) {
      visits.push(v);
      if (visits.length > maxVisits) visits.shift();
      out.push(v);
    }
  }

  /** Feed one sample. Returns visits that were just closed. */
  function update(hit, t) {
    const out = [];
    const key = keyOf(hit);
    if (!cur) {
      if (key) cur = { key, aoiType: hit.aoiType, aoiId: hit.aoiId, start: t, lastSeen: t };
      pending = null;
      return out;
    }
    if (key === cur.key) {
      cur.lastSeen = t;
      pending = null;
      return out;
    }
    if (!pending || pending.key !== key) pending = { key, hit, since: t };
    if (t - pending.since >= graceMs) {
      closeCur(cur.lastSeen, out);
      if (pending.key)
        cur = { key: pending.key, aoiType: pending.hit.aoiType, aoiId: pending.hit.aoiId, start: pending.since, lastSeen: t };
      pending = null;
    }
    return out;
  }

  function flush() {
    const out = [];
    if (cur) closeCur(cur.lastSeen, out);
    pending = null;
    return out;
  }

  function clipped(now, windowMs) {
    const from = now - windowMs;
    const list = [];
    for (const v of visits) {
      if (v.end <= from) continue;
      const start = Math.max(v.start, from);
      list.push({ ...v, origStart: v.start, start, dwellMs: v.end - start });
    }
    if (cur) {
      const start = Math.max(cur.start, from);
      const dwellMs = cur.lastSeen - start;
      if (dwellMs > 0)
        list.push({ aoiType: cur.aoiType, aoiId: cur.aoiId, origStart: cur.start, start, end: cur.lastSeen, dwellMs, open: true });
    }
    return list;
  }

  /** Todi et al. activation: B = Σ (now − t_j)^−ρ, ρ=0.5; seconds, floored at 1s so one visit ≤ 1. */
  function familiarity(aoiId, now, { before = Infinity } = {}) {
    let B = 0;
    for (const v of visits) {
      if (v.aoiType !== cardType || v.aoiId !== aoiId || v.start >= before) continue;
      B += Math.max((now - v.start) / 1000, 1) ** -0.5;
    }
    return B;
  }

  function features(now, windowMs, layout) {
    const list = clipped(now, windowMs).filter((v) => v.aoiType === cardType && v.dwellMs > 0);
    const idxOf = (id) => layout?.byId?.[id]?.index;
    const groupOf = (id) => layout?.byId?.[id]?.group ?? null;
    const dwellByCard = {};
    const groupDwell = {};
    const seen = new Set();
    let total = 0, transitions = 0, serialTransitions = 0, backJumps = 0, revisits = 0;
    let groupedTransitions = 0, sameGroupTransitions = 0;
    let prev = null;
    for (const v of list) {
      dwellByCard[v.aoiId] = (dwellByCard[v.aoiId] || 0) + v.dwellMs;
      total += v.dwellMs;
      const g = groupOf(v.aoiId);
      if (g != null) groupDwell[g] = (groupDwell[g] || 0) + v.dwellMs;
      if (!prev || prev.aoiId !== v.aoiId) {
        if (seen.has(v.aoiId)) revisits++;
        seen.add(v.aoiId);
      }
      if (prev && prev.aoiId !== v.aoiId) {
        transitions++;
        const a = idxOf(prev.aoiId), b = idxOf(v.aoiId);
        if (a != null && b != null) {
          if (b === a + 1) serialTransitions++;
          else if (b < a) backJumps++;
        }
        const ga = groupOf(prev.aoiId), gb = groupOf(v.aoiId);
        if (ga != null && gb != null) {
          groupedTransitions++;
          if (ga === gb) sameGroupTransitions++;
        }
      }
      prev = v;
    }
    let topCardId = null, topDwell = 0;
    for (const [id, ms] of Object.entries(dwellByCard)) if (ms > topDwell) (topDwell = ms), (topCardId = id);
    const familiar = {};
    for (const id of Object.keys(dwellByCard)) familiar[id] = familiarity(id, now, { before: now - windowMs });
    return {
      windowMs, totalDwellMs: total, transitions, serialTransitions, backJumps, revisits,
      distinctCards: seen.size, dwellByCard, topCardId, topDwellMs: topDwell,
      topShare: total ? topDwell / total : 0,
      groupDwell, groupedTransitions, sameGroupTransitions, familiar, visitCount: list.length,
    };
  }

  /** Continuous time on the card the gaze is on right now (grace-merged). */
  function currentCardDwell() {
    return cur && cur.aoiType === cardType ? { aoiId: cur.aoiId, ms: cur.lastSeen - cur.start } : null;
  }

  return { update, flush, features, familiarity, currentCardDwell, visits: () => visits.slice() };
}
