// The one active assist suggestion (e.g. "compare these cards"), set by the engine, read by host UI.
export function createAssistStore() {
  let current = null; // { kind, ids, reason, t }
  const subs = new Set();
  return {
    get: () => current,
    set(v) { current = v ? Object.freeze({ ...v }) : null; subs.forEach((fn) => fn()); },
    clear() { if (current) { current = null; subs.forEach((fn) => fn()); } },
    subscribe(fn) { subs.add(fn); return () => subs.delete(fn); },
  };
}
export const assistStore = createAssistStore();
