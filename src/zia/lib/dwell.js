// Timestamp-based dwell tracker. Pure: no timers, no DOM, replayable from a recording.
// step(hit, t) -> array of { type: 'DWELL_CONFIRMED' | 'DWELL_END', target, dwellMs, t }
export function createDwellTracker({ thresholdMs = 350, graceMs = 120 } = {}) {
  let cur = null; // AOI currently being fixated
  let cand = null; // a different AOI seen while `cur` is inside its grace window

  const endCur = (out) => {
    if (cur?.confirmed) {
      out.push({
        type: "DWELL_END",
        target: cur.target,
        dwellMs: cur.lastSeen - cur.start,
        t: cur.lastSeen,
      });
    }
    cur = null;
  };

  function step(hit, t) {
    const out = [];
    const key = hit ? `${hit.aoiType}:${hit.aoiId}` : null;
    const target = hit ? { aoiType: hit.aoiType, aoiId: hit.aoiId } : null;

    if (cur) {
      if (key === cur.key) {
        cur.lastSeen = t;
        cand = null;
      } else if (key) {
        if (!cand || cand.key !== key) cand = { key, target, start: t, lastSeen: t };
        else cand.lastSeen = t;
      }
      if (t - cur.lastSeen > graceMs) {
        endCur(out);
        if (cand && t - cand.lastSeen <= graceMs) cur = { ...cand, confirmed: false };
        cand = null;
      }
    } else if (key) {
      cur = { key, target, start: t, lastSeen: t, confirmed: false };
    }

    if (cur && !cur.confirmed && cur.lastSeen - cur.start >= thresholdMs) {
      cur.confirmed = true;
      out.push({ type: "DWELL_CONFIRMED", target: cur.target, dwellMs: cur.lastSeen - cur.start, t });
    }
    return out;
  }

  function flush() {
    const out = [];
    endCur(out);
    cand = null;
    return out;
  }

  const current = () => (cur ? { key: cur.key, target: cur.target, start: cur.start, lastSeen: cur.lastSeen, confirmed: cur.confirmed } : null);

  return { step, flush, current };
}
