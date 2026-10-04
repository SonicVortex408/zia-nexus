// External store: cards subscribe per id, so flipping one card re-renders only that card.
// meta (optional) explains WHY a card is expanded — read by the card's transparency cue.
export function createAdaptiveStore() {
  const state = new Map();
  const meta = new Map();
  const subs = new Map();
  let open = null;
  const notify = (id) => subs.get(id)?.forEach((fn) => fn());
  const get = (id) => state.get(id) || "default";
  const getMeta = (id) => meta.get(id) ?? null;
  function set(id, value, why = null) {
    if (get(id) === value) return;
    if (value === "expanded" && open && open !== id) set(open, "default"); // one open card at a time
    state.set(id, value);
    if (value === "expanded" && why) meta.set(id, Object.freeze({ ...why }));
    else meta.delete(id);
    if (value === "expanded") open = id;
    else if (open === id) open = null;
    notify(id);
  }
  function subscribe(id, fn) {
    if (!subs.has(id)) subs.set(id, new Set());
    subs.get(id).add(fn);
    return () => subs.get(id)?.delete(fn);
  }
  function reset() {
    const ids = [...state.keys()];
    state.clear();
    meta.clear();
    open = null;
    ids.forEach(notify);
  }
  return { get, getMeta, set, subscribe, reset, openCardId: () => open };
}
export const adaptiveStore = createAdaptiveStore();
