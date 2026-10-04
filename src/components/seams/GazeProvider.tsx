import { createContext, useContext, useEffect, useRef, type MutableRefObject, type ReactNode } from "react";
import { useDemoFlag } from "./StudyMode";
import { setTelemetryContext } from "@/lib/telemetry";
import { gazeBus } from "@/zia/lib/gazeBus.js";

export interface GazeSample { x: number; y: number; rawX?: number; rawY?: number; t: number }

const GazeContext = createContext<MutableRefObject<GazeSample | null>>({ current: null });

/**
 * Exposes the latest gaze sample as a ref fed by src/zia gazeBus — never React state per sample.
 * The demo (mouse) feed now comes from ZiaRuntime's EyeTracker under ?demo=1.
 */
// LOGIC-SEAM: WebGazer — WIRED. EyeTracker → Kalman → gazeBus; this ref only mirrors the bus for readers.
export function GazeProvider({ children }: { children: ReactNode }) {
  const latest = useRef<GazeSample | null>(null);
  const demo = useDemoFlag();
  useEffect(() => setTelemetryContext({ demo }), [demo]);
  useEffect(() => { const off = gazeBus.subscribe((s: GazeSample) => { latest.current = s; }); return () => { off(); }; }, []);
  return (
    <GazeContext.Provider value={latest}>
      {demo && <span role="status" data-gaze-ignore className="pointer-events-none fixed bottom-12 left-4 z-40 rounded-full bg-rating px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-ink shadow">Demo mode</span>}
      {children}
    </GazeContext.Provider>
  );
}

/** Returns a ref; read `.current` inside rAF/handlers. */
export const useGazeRef = () => useContext(GazeContext);
