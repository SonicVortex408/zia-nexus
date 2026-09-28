import { createContext, useContext, type ReactNode } from "react";
import { useRouterState } from "@tanstack/react-router";

export type StudyMode = "adaptive" | "static";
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

export function StudyModeProvider({ children }: { children: ReactNode }) {
  const mode = useSearchFlag("mode") === "static" ? "static" : "adaptive";
  return <StudyModeContext.Provider value={mode}>{children}</StudyModeContext.Provider>;
}

export const useStudyMode = () => useContext(StudyModeContext);
