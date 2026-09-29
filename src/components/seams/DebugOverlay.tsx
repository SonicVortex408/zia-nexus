import { useSearchFlag, useStudyMode } from "./StudyMode";

/** ?debug=1 — session label. The live gaze/AOI/gate readout is GazeDebugBar inside ZiaRuntime. */
export function DebugOverlay() {
  const on = useSearchFlag("debug") === "1";
  const mode = useStudyMode();
  if (!on) return null;
  return (
    <div aria-hidden className="pointer-events-none fixed bottom-3 right-3 z-[100] rounded-md bg-ink/85 px-3 py-2 font-mono text-[10px] text-primary-foreground" data-debug-overlay>
      debug · mode={mode}
    </div>
  );
}
