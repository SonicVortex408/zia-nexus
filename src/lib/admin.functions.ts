import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/** Server-side role check against the separate user_roles table. */
export const getResearcherAccess = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "researcher" });
    return { isResearcher: !error && data === true };
  });

/** Researcher-only summary; refuses everyone else on the server. */
export const getResearchSummary = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: ok } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "researcher" });
    if (ok !== true) throw new Response("Forbidden", { status: 403 });
    // Groups and calibration live in each lab browser (recordings); the server only knows who signed up.
    const { count, error } = await context.supabase.from("profiles").select("id", { count: "exact", head: true });
    if (error) throw new Error("Could not load profiles");
    return { accounts: count ?? 0 };
  });
