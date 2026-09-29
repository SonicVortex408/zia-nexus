// In-memory buffer + chunked localStorage persistence.
//  • writes are batched (flushEvery events or flushMs), one setItem per chunk
//  • the index key is written LAST, so a failed write never corrupts the readable set
//  • nothing is dropped silently: dropped/full/failures are exposed via stats()
export function createEventQueue({
  storage,
  key = "zia:events",
  flushEvery = 25,
  flushMs = 2000,
  maxPending = 5000,
  maxBytes = 4_000_000,
  setTimer = (fn, ms) => setTimeout(fn, ms),
  clearTimer = (id) => clearTimeout(id),
  onError,
} = {}) {
  let pending = [];
  let timer = null;
  let dropped = 0;
  let full = false;
  let failures = 0;
  const idxKey = `${key}:index`;
  const chunkKey = (n) => `${key}:chunk:${n}`;

  const readIndex = () => {
    try {
      const raw = storage?.getItem(idxKey);
      return raw ? JSON.parse(raw) : { nextChunk: 0, count: 0, bytes: 0 };
    } catch {
      return { nextChunk: 0, count: 0, bytes: 0 };
    }
  };

  function schedule() {
    if (timer || !pending.length) return;
    timer = setTimer(() => {
      timer = null;
      flush();
    }, flushMs);
  }

  function push(e) {
    pending.push(e);
    if (pending.length > maxPending) {
      pending.shift();
      dropped++;
    }
    if (pending.length >= flushEvery) flush();
    else schedule();
  }

  function flush() {
    if (timer) {
      clearTimer(timer);
      timer = null;
    }
    if (!pending.length || !storage) return { written: 0 };
    if (full) return { written: 0, full: true };
    const batch = pending;
    const s = JSON.stringify(batch);
    const idx = readIndex();
    if (idx.bytes + s.length > maxBytes) {
      full = true;
      onError?.(new Error("queue_full"));
      return { written: 0, full: true };
    }
    try {
      storage.setItem(chunkKey(idx.nextChunk), s);
      storage.setItem(idxKey, JSON.stringify({ nextChunk: idx.nextChunk + 1, count: idx.count + batch.length, bytes: idx.bytes + s.length }));
      pending = [];
      return { written: batch.length };
    } catch (err) {
      failures++;
      onError?.(err);
      try {
        storage.removeItem(chunkKey(idx.nextChunk));
      } catch {}
      return { written: 0, error: true }; // pending kept; retried on next flush
    }
  }

  function drain() {
    const out = [];
    const idx = readIndex();
    for (let n = 0; n < idx.nextChunk; n++) {
      try {
        const raw = storage?.getItem(chunkKey(n));
        if (raw) out.push(...JSON.parse(raw));
      } catch {
        /* corrupt chunk skipped, counted below */
        failures++;
      }
    }
    return out.concat(pending);
  }

  function clear() {
    const idx = readIndex();
    for (let n = 0; n < idx.nextChunk; n++) {
      try {
        storage?.removeItem(chunkKey(n));
      } catch {}
    }
    try {
      storage?.removeItem(idxKey);
    } catch {}
    pending = [];
    dropped = 0;
    full = false;
    failures = 0;
    if (timer) clearTimer(timer), (timer = null);
  }

  /** Remove only matching events (e.g. one participant's data) and keep everyone else's. Returns how many were removed. */
  function removeWhere(pred) {
    const all = drain();
    const keep = all.filter((e) => !pred(e));
    clear();
    keep.forEach((e) => pending.push(e));
    flush();
    return all.length - keep.length;
  }

  const stats = () => ({ pending: pending.length, persisted: readIndex().count, dropped, full, failures });

  return { push, flush, drain, clear, removeWhere, stats };
}

/** Flush when the tab is hidden or closing so the last events are never lost. */
export function attachPageLifecycle(queue, win = window, doc = document) {
  const onHide = () => queue.flush();
  const onVis = () => doc.visibilityState === "hidden" && queue.flush();
  win.addEventListener("pagehide", onHide);
  doc.addEventListener("visibilitychange", onVis);
  return () => {
    win.removeEventListener("pagehide", onHide);
    doc.removeEventListener("visibilitychange", onVis);
  };
}
