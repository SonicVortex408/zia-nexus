import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export type UserRole = "researcher" | "participant";

/**
 * UI-only role hint read from the user's own role rows (RLS: own rows only).
 * Controls what is shown; real access is still enforced server-side in admin.functions.ts.
 */
export function useUserRole() {
  const [role, setRole] = useState<UserRole | null>(null);
  useEffect(() => {
    let active = true;
    const load = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) { if (active) setRole(null); return; }
      const { data } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", session.user.id)
        .eq("role", "researcher")
        .maybeSingle();
      if (active) setRole(data ? "researcher" : "participant");
    };
    load();
    const { data: sub } = supabase.auth.onAuthStateChange((e) => {
      if (e === "SIGNED_IN" || e === "SIGNED_OUT" || e === "USER_UPDATED") load();
    });
    return () => { active = false; sub.subscription.unsubscribe(); };
  }, []);
  return { role, isResearcher: role === "researcher", loading: role === null };
}
