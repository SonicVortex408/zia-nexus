// Counterbalanced assignment (not a coin flip): participants are taken in blocks of 2, each block containing
// one adaptive + one static, order shuffled by a seeded PRNG → group sizes never differ by more than 1.
function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function modeForParticipant(participantNumber, seed = 20261112) {
  const block = Math.floor((participantNumber - 1) / 2);
  const pos = (participantNumber - 1) % 2;
  const flip = mulberry32(seed + block)() < 0.5;
  const order = flip ? ["adaptive", "static"] : ["static", "adaptive"];
  return order[pos];
}

const KEY = "zia:studyMode";
/** First assignment wins for the whole session; ?mode= is honoured ONLY at setup and only when allowOverride. */
export function assignStudyMode({ participantNumber, storage, urlMode, allowOverride = false }) {
  const existing = storage?.getItem(KEY);
  if (existing) return existing;
  const mode = allowOverride && (urlMode === "adaptive" || urlMode === "static") ? urlMode : modeForParticipant(participantNumber);
  storage?.setItem(KEY, mode);
  return mode;
}
export const getStudyMode = (storage) => storage?.getItem(KEY) || "adaptive";
export const clearStudyMode = (storage) => storage?.removeItem(KEY);
