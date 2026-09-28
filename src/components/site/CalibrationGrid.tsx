import { useState } from "react";
import { Check } from "lucide-react";
import { CALIBRATION_POINTS, CLICKS_PER_POINT, type CalibrationPoint, type CapturedSample } from "@/lib/calibration";

/** Renders calibration points from data; emits each captured click. */
export function CalibrationGrid({ points = CALIBRATION_POINTS, clicksPerPoint = CLICKS_PER_POINT, onPointCaptured, onComplete }: {
  points?: CalibrationPoint[];
  clicksPerPoint?: number;
  onPointCaptured?: (sample: CapturedSample) => void;
  onComplete?: () => void;
}) {
  const [clicks, setClicks] = useState<Record<number, number>>({});
  function hit(p: CalibrationPoint, e: React.MouseEvent) {
    const n = Math.min((clicks[p.id] ?? 0) + 1, clicksPerPoint);
    const next = { ...clicks, [p.id]: n };
    setClicks(next);
    onPointCaptured?.({ pointId: p.id, clientX: e.clientX, clientY: e.clientY, t: performance.now(), clicks: n });
    if (points.every((q) => (next[q.id] ?? 0) >= clicksPerPoint)) onComplete?.();
  }
  return (
    <>
      {points.map((p) => {
        const c = clicks[p.id] ?? 0;
        const complete = c >= clicksPerPoint;
        return (
          <button key={p.id} onClick={(e) => hit(p, e)} aria-label={`Calibration point ${p.id + 1}, ${c} of ${clicksPerPoint}`} data-calibration-point={p.id}
            className="absolute grid h-8 w-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full transition focus:outline-none focus-visible:ring-2 focus-visible:ring-surface"
            style={{ left: `${p.x}%`, top: `${p.y}%`, background: complete ? "var(--success)" : `color-mix(in oklab, var(--destructive) ${100 - c * 18}%, var(--surface))` }}>
            {complete && <Check className="h-4 w-4" />}
          </button>
        );
      })}
    </>
  );
}
