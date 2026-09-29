// Tiny pub/sub so gaze samples never pass through React state.
// Sample shape: { x, y, rawX, rawY, t }  (t = performance.now())
const listeners = new Set();

export const gazeBus = {
  emit(sample) {
    listeners.forEach((fn) => fn(sample));
  },
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
};
