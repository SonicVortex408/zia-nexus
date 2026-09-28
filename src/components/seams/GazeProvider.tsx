import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useSearchFlag } from "./StudyMode";
import { setTelemetryContext, track } from "@/lib/telemetry";

export interface GazeSample { x: number; y: number; confidence: number; status: "demo" | "live" | "lost" }

const GazeContext = createContext<GazeSample | null>(null);
const GazeSetterContext = createContext<(s: GazeSample | null) => void>(() => {});

/** Holds the latest gaze sample. TODO(core): WebGazer feeds this via useGazeSetter(). */
// LOGIC-SEAM: WebGazer — call useGazeSetter()(sample) from the WebGazer listener (after Kalman) to feed this context.
export function GazeProvider({ children }: { children: ReactNode }) {
  const [sample, setSample] = useState<GazeSample | null>(null);
  const demo = useSearchFlag("demo") === "1";
  useEffect(() => setTelemetryContext({ demo }), [demo]);
  return (
    <GazeSetterContext.Provider value={setSample}>
      <GazeContext.Provider value={sample}>
        {demo && <MouseGazeSimulator />}
        {demo && <span role="status" className="fixed right-3 top-3 z-[110] rounded-full bg-rating px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-ink shadow">Demo mode</span>}
        {children}
      </GazeContext.Provider>
    </GazeSetterContext.Provider>
  );
}

/** ?demo=1 — pointer position stands in for gaze. */
function MouseGazeSimulator() {
  const setSample = useContext(GazeSetterContext);
  useEffect(() => {
    let frame = 0;
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        setSample({ x: e.clientX, y: e.clientY, confidence: 1, status: "demo" });
        track({ type: "gaze", t: performance.now(), x: e.clientX, y: e.clientY });
      });
    };
    window.addEventListener("pointermove", onMove);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("pointermove", onMove); setSample(null); };
  }, [setSample]);
  return null;
}

export const useGaze = () => useContext(GazeContext);
export const useGazeSetter = () => useContext(GazeSetterContext);
