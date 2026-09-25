import type { GazeEvent, SearchPattern } from "../events/schema";

/** Visual-search classification (Bailly et al. closed-form models). TODO(core): implement. */
export function classifySearchPattern(_window: GazeEvent[]): SearchPattern {
  return "unknown";
}
