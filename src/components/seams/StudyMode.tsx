import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useRouterState } from "@tanstack/react-router";
import { setTelemetryContext } from "@/lib/telemetry";
import type { StudyMode } from "@/lib/telemetry.types";
import { assignStudyMode as ziaAssign } from "@/zia/lib/studyMode.js";
import { useA11yPrefs } from "@/lib/a11yPrefs";

export type { StudyMode };
const KEY = "zia:studyMode"; // same key as src/zia/lib/studyMode.js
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

const DEMO_KEY = "zia:demo";
/**
 * ?demo=1 sticks for the browser session (until ?demo=0 or data deletion): in-app navigation drops the query,
 * and a demo run must never start stamping its events as real participant data mid-session.
 */
export function useDemoFlag(): boolean {
  const flag = useSearchFlag("demo");
  const [sticky, setSticky] = useState(false);
  useEffect(() => {
    try {
      if (flag === "1") sessionStorage.setItem(DEMO_KEY, "1");
      else if (flag === "0") sessionStorage.removeItem(DEMO_KEY);
      setSticky(sessionStorage.getItem(DEMO_KEY) === "1");
    } catch { setSticky(false); }
  }, [flag]);
  return flag === "1" || (flag !== "0" && sticky);
}

export function readStoredStudyMode(): StudyMode | null {
  try { const v = sessionStorage.getItem(KEY); return v === "adaptive" || v === "static" ? v : null; } catch { return null; }
}

/**
 * Counterbalanced (src/zia modeForParticipant). First assignment wins for the session.
 * urlMode is honoured only when allowOverride (researchers on the setup page).
 */
export function assignStudyMode(participantNumber: number, opts: { urlMode?: string; allowOverride?: boolean } = {}): StudyMode {
  const mode = ziaAssign({ participantNumber, storage: sessionStorage, urlMode: opts.urlMode, allowOverride: opts.allowOverride }) as StudyMode;
  window.dispatchEvent(new Event(EVENT));
  return mode;
}

export function StudyModeProvider({ children }: { children: ReactNode }) {
  const [assigned, setMode] = useState<StudyMode>("adaptive");
  // "Turn off adaptive UI" (accessibility settings): the session behaves as the static baseline from then on
  const optOut = useA11yPrefs().adaptiveOff;
  const mode: StudyMode = optOut ? "static" : assigned;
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
