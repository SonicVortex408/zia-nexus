import type { Point } from "../signal/kalman";

export interface AOIHit {
  id: string;
  type: string;
  rect: DOMRect;
}

/**
 * Semantic AOI engine: maps a gaze point to the tagged element under it.
 * Elements opt in with data-aoi-type / data-aoi-id.
 * TODO(core): debounced rect cache refresh (scroll/resize), margin tolerance, performance tuning.
 * LOGIC-SEAM: AOI engine — debounced rect cache replaces the per-call querySelectorAll scan.
 */
export function hitTest(p: Point, root: ParentNode = document): AOIHit | null {
  const nodes = root.querySelectorAll<HTMLElement>("[data-aoi-id]");
  for (const el of nodes) {
    const rect = el.getBoundingClientRect();
    if (p.x >= rect.left && p.x <= rect.right && p.y >= rect.top && p.y <= rect.bottom) {
      return { id: el.dataset.aoiId!, type: el.dataset.aoiType ?? "unknown", rect };
    }
  }
  return null;
}
