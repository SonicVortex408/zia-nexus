import { useEffect } from "react";
import { useUserRole } from "@/hooks/useUserRole";
import { setTelemetryContext } from "@/zia/lib/telemetry.js";

/**
 * Researchers and participants use the same study flow and features. Every event carries the signed-in role so
 * researcher test runs stay out of the arm comparison unless the dashboard is asked to include them.
 */
export function RoleStamp() {
  const { role } = useUserRole();
  useEffect(() => { setTelemetryContext({ role }); }, [role]);
  return null;
}
