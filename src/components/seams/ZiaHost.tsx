import { useEffect, useState } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { ZiaRuntime } from "@/zia/components/gaze/ZiaRuntime.jsx";
import { CATALOG_VERSION } from "@/data/catalog";
import { readStudy } from "@/lib/study";
import { useSearchFlag, useStudyMode } from "./StudyMode";

/** Study routes where the camera/engine may run. Everything else (landing, consent, setup, survey, debrief, admin, info) is off. */
const STUDY_ROUTES = [/^\/calibrate$/, /^\/shop$/, /^\/product\//, /^\/search$/, /^\/category\//, /^\/cart$/, /^\/checkout$/, /^\/task$/];

/** Mounted once in the root layout so the camera persists across study pages. Never starts before consent. */
export function ZiaHost() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const mode = useStudyMode();
  const demo = useSearchFlag("demo") === "1";
  const navigate = useNavigate();
  const [study, setStudy] = useState<{ consent: boolean; pid: string | null }>({ consent: false, pid: null });
  useEffect(() => {
    const s = readStudy();
    setStudy({ consent: Boolean(s.consentAt), pid: s.participantId ?? null });
  }, [pathname]);
  const onStudyRoute = STUDY_ROUTES.some((r) => r.test(pathname));
  const enabled = study.consent && onStudyRoute;
  if (!enabled) return null;
  return (
    <ZiaRuntime
      enabled={enabled}
      mode={mode}
      demo={demo}
      participantId={study.pid as never /* JS default null narrows the inferred type */}
      catalogVersion={CATALOG_VERSION}
      onCalibrated={() => { if (pathname === "/calibrate") void navigate({ to: "/task" }); }}
    />
  );
}
