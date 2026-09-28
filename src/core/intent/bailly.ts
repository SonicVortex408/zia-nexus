import type { GazeEvent, SearchPattern } from "../events/schema";

/** Heuristic classifier for serial, recall, and foraging search traces. */
export function classifySearchPattern(window: GazeEvent[]): SearchPattern {
  const samples = window.filter((event) => event.aoiId).slice(-12);
  if (samples.length < 4) return "unknown";
  const ids = samples.map((event) => event.aoiId as string);
  const unique = new Set(ids).size;
  const revisited = ids.some((id, index) => ids.slice(0, Math.max(0, index - 1)).includes(id));
  if (revisited && unique <= Math.ceil(samples.length / 2)) return "recall";
  const verticalMoves = samples.slice(1).map((event, index) => Math.sign(event.y - samples[index].y)).filter(Boolean);
  const dominant = Math.abs(verticalMoves.reduce((sum, direction) => sum + direction, 0));
  if (verticalMoves.length >= 3 && dominant / verticalMoves.length >= 0.75) return "serial";
  return unique / samples.length >= 0.65 ? "foraging" : "unknown";
}
