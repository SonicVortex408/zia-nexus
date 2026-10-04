import { useEffect } from "react";
import { useUserRole } from "@/hooks/useUserRole";
import { setTelemetryContext } from "@/zia/lib/telemetry.js";
import { startStudySync } from "@/lib/studySync";

/**
 * Researchers and participants use the same study flow and features. Every event carries the signed-in role so
 * researcher test runs stay out of the arm comparison unless the dashboard is asked to include them.
 */
export function RoleStamp() {
  const { role } = useUserRole();
  useEffect(() => { setTelemetryContext({ role }); }, [role]);
  // uploads consented sessions to the study database every few seconds (no-op without consent v3 / sign-in)
  useEffect(() => { startStudySync(); }, []);
  return null;
}
