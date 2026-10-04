import { useEffect, useState } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { ZiaRuntime } from "@/zia/components/gaze/ZiaRuntime.jsx";
import { CATALOG_VERSION } from "@/data/catalog";
import { CALIBRATION_START_EVENT, hasCurrentConsent, readStudy, writeStudy } from "@/lib/study";
import { useDemoFlag, useStudyMode } from "./StudyMode";

/**
 * Once calibrated, tracking continues on every page (order confirmation, wishlist, account…): unmounting the runtime
 * throws the calibration away, which forced a recalibration after checkout. It stops only where the study is not
 * running: before it starts (sign-in, consent, participant number) and once it is over (thank-you page).
 */
const STOP_ROUTES = [/^\/auth$/, /^\/consent$/, /^\/participant$/, /^\/debrief$/];

/** Mounted once in the root layout so an explicitly started camera persists across study pages. */
export function ZiaHost() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const mode = useStudyMode();
  const demo = useDemoFlag();
  const navigate = useNavigate();
  const [study, setStudy] = useState<{ consent: boolean; pid: string | null }>({ consent: false, pid: null });
  const [cameraRequested, setCameraRequested] = useState(false);
  const [calibrationActive, setCalibrationActive] = useState(false);
  useEffect(() => {
    const s = readStudy();
    setStudy({ consent: hasCurrentConsent(s), pid: s.participantId ?? null });
  }, [pathname]);
  useEffect(() => {
    const start = () => setCameraRequested(true);
    window.addEventListener(CALIBRATION_START_EVENT, start);
    return () => window.removeEventListener(CALIBRATION_START_EVENT, start);
  }, []);
  const onTrackingRoute = !STOP_ROUTES.some((r) => r.test(pathname));
  // LOGIC-SEAM: WebGazer — only an explicit click on /calibrate can first mount the camera runtime.
  const enabled = study.consent && ((pathname === "/calibrate" && cameraRequested) || (calibrationActive && onTrackingRoute));
  if (!enabled) return null;
  return (
    <ZiaRuntime
      enabled={enabled}
      mode={mode}
      demo={demo}
      participantId={study.pid as never /* JS default null narrows the inferred type */}
      catalogVersion={CATALOG_VERSION}
      onCalibrated={() => {
        setCalibrationActive(true);
        writeStudy({ calibratedAt: new Date().toISOString() });
        if (pathname === "/calibrate") void navigate({ to: "/task" });
      }}
    />
  );
}
