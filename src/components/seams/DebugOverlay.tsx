import { useSearchFlag, useStudyMode } from "./StudyMode";
import { useGaze } from "./GazeProvider";

/** ?debug=1 — empty shell for gaze point, AOI bounds, and intent state. */
export function DebugOverlay() {
  const on = useSearchFlag("debug") === "1";
  const gaze = useGaze();
  const mode = useStudyMode();
  if (!on) return null;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[100]" data-debug-overlay>
      {gaze && (
        <span className="absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-brand" style={{ left: gaze.x, top: gaze.y }} />
      )}
      <div className="absolute bottom-3 left-3 rounded-md bg-ink/85 px-3 py-2 font-mono text-[10px] text-primary-foreground">
        debug · mode={mode} · gaze={gaze ? `${Math.round(gaze.x)},${Math.round(gaze.y)} (${gaze.status})` : "null"}
      </div>
    </div>
  );
}
