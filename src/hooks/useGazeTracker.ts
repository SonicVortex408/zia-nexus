import { useCallback, useEffect, useRef, useState } from "react";
import { broker } from "@/core/events/broker";
import { createKalman2D } from "@/core/signal/kalman";
import { hitTest } from "@/core/aoi/engine";

export type TrackerStatus = "idle" | "requesting" | "denied" | "ready";

/**
 * Frontend wrapper around the gaze source.
 * TODO(core): replace the mouse fallback with WebGazer.js (setGazeListener) once integrated.
 * LOGIC-SEAM: WebGazer — swap the pointermove listener below for webgazer.setGazeListener().
 */
export function useGazeTracker() {
  const [status, setStatus] = useState<TrackerStatus>("idle");
  const kalman = useRef(createKalman2D());

  const requestCamera = useCallback(async () => {
    setStatus("requesting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      stream.getTracks().forEach((t) => t.stop()); // WebGazer will own the stream
      setStatus("ready");
    } catch {
      setStatus("denied");
    }
  }, []);

  useEffect(() => {
    if (status !== "ready") return;
    const onMove = (e: PointerEvent) => {
      const p = kalman.current.filter({ x: e.clientX, y: e.clientY });
      const hit = hitTest(p);
      broker.publish({ type: "gaze", t: performance.now(), ...p, aoiId: hit?.id ?? null, aoiType: hit?.type ?? null });
    };
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, [status]);

  return { status, requestCamera };
}
