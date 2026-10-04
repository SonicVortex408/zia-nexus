"use client";
// Mount ONCE in a layout that survives navigation (so the camera/engine keep running between pages).
// Props come from the host app's providers:
//   enabled      false until consent is given (and off on consent/survey/debrief/admin routes) → camera never starts early
//   mode         'adaptive' | 'static'  (from the study-mode provider; never read from the URL here)
//   demo         true under ?demo=1 → mouse stands in for gaze, calibration skipped, every event flagged demo
//   onCalibrated called once calibration is accepted/continued: ({accepted, meanErrorPx, attempt, forced?, demo?})
import { useEffect, useState } from "react";
import { EyeTracker } from "./EyeTracker.jsx";
import { GazeDebugBar } from "./GazeDebugBar.jsx";
import { GazeTrailOverlay } from "./GazeTrailOverlay.jsx";
import { GazeBubble } from "./GazeBubble.jsx";
import { useZiaEngine } from "../../hooks/useZiaEngine.js";
import { useSignalQuality } from "../../hooks/useSignalQuality.js";
import { initRuntime } from "../../lib/runtime.js";
import { track } from "../../lib/telemetry.js";

export function ZiaRuntime({ enabled = true, mode = "adaptive", demo = false, participantId = null, catalogVersion = "1.0.0", onCalibrated }) {
  const [ready, setReady] = useState(false);
  const [calibrated, setCalibrated] = useState(false);
  const [calibrationQuality, setCalibrationQuality] = useState("ok");
  const [errorPx, setErrorPx] = useState(null);

  useEffect(() => {
    if (!enabled) return;
    initRuntime({ participantId, catalogVersion, studyMode: mode, demo });
    track("session", { action: "start" });
    setReady(true);
  }, [enabled, mode, demo, participantId, catalogVersion]);

  // live signal quality (face lost, low light, jitter) pauses adaptation; a forced calibration keeps it off for good
  const live = useSignalQuality({ enabled: enabled && ready && calibrated, demo });
  const quality = calibrationQuality === "ok" ? live.state : calibrationQuality;
  useZiaEngine({ enabled: enabled && ready && calibrated, mode, demo, quality });

  if (!enabled || !ready) return null;
  return (
    <>
      <EyeTracker
          quality={quality}
          qualityReasons={live.reasons}
          demo={demo}
          onCalibrationResult={(r) => track("calibration", r)}
          onCalibrated={(r) => {
            setCalibrationQuality(r.accepted ? "ok" : "poor"); // forced/inaccurate calibration: keep logging, disable adaptation
            setErrorPx(r.meanErrorPx ?? null);
            setCalibrated(true);
            onCalibrated?.(r);
          }}
      />
      <GazeDebugBar />
      <GazeTrailOverlay />
      {calibrated && <GazeBubble errorPx={errorPx || 60} quality={quality} />}
    </>
  );
}
