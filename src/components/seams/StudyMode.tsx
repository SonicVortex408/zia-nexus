import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useRouterState } from "@tanstack/react-router";
import { setTelemetryContext } from "@/lib/telemetry";
import type { StudyMode } from "@/lib/telemetry.types";

export type { StudyMode };
const KEY = "nexus.studyMode.v1";
const EVENT = "nexus:studymode";
const StudyModeContext = createContext<StudyMode>("adaptive");

/** Reads a raw search value (TanStack parses "1" to a number). */
export function useSearchFlag(key: string): string | undefined {
  return useRouterState({
    select: (s) => {
      const v = (s.location.search as Record<string, unknown>)[key];
      return v === undefined || v === null ? undefined : String(v);
    },
  });
}

export function readStoredStudyMode(): StudyMode | null {
  try { const v = sessionStorage.getItem(KEY); return v === "adaptive" || v === "static" ? v : null; } catch { return null; }
}

/** First assignment wins for the rest of the session. Called only from participant setup. */
export function assignStudyMode(mode: StudyMode): StudyMode {
  const existing = readStoredStudyMode();
  if (existing) return existing;
  try { sessionStorage.setItem(KEY, mode); } catch { /* ignore */ }
  window.dispatchEvent(new Event(EVENT));
  return mode;
}

/** Mode comes from session storage only; ?mode= in the URL is ignored outside participant setup. */
export function StudyModeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<StudyMode>("adaptive");
  useEffect(() => {
    const sync = () => setMode(readStoredStudyMode() ?? "adaptive");
    sync();
    window.addEventListener(EVENT, sync);
    return () => window.removeEventListener(EVENT, sync);
  }, []);
  useEffect(() => setTelemetryContext({ studyMode: mode }), [mode]);
  return <StudyModeContext.Provider value={mode}>{children}</StudyModeContext.Provider>;
}

export const useStudyMode = () => useContext(StudyModeContext);
