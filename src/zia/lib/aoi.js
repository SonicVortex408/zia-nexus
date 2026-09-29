import { GAZE_CONFIG } from "./config.js";

// Resolve a screen point to the AOI under it (or null).
// Looks through overlays/WebGazer UI so they never steal the hit.
export function resolveAOI(x, y, { selector = "[data-aoi-type]", ignore = GAZE_CONFIG.ignoreSelector } = {}) {
  if (typeof document === "undefined") return null;
  if (x == null || y == null || x < 0 || y < 0 || x > window.innerWidth || y > window.innerHeight) return null;

  const topmost = document
    .elementsFromPoint(x, y)
    .find((el) => !el.closest(ignore));
  if (!topmost) return null;

  const aoi = topmost.closest(selector);
  if (!aoi) return null;

  const part = topmost.closest("[data-aoi-part]");
  return {
    aoiType: aoi.getAttribute("data-aoi-type"),
    aoiId: aoi.getAttribute("data-aoi-id"),
    aoiPart: part && aoi.contains(part) ? part.getAttribute("data-aoi-part") : null,
    rect: aoi.getBoundingClientRect(),
  };
}
