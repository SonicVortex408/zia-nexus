import { useEffect, useState } from "react";
import { nextStudyStep, subscribeStudy } from "@/lib/study";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ClipboardList, FlaskConical, LogOut } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useUserRole } from "@/hooks/useUserRole";

export function AccountBar() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [name, setName] = useState<string | null>(null);
  const { role, isResearcher } = useUserRole();
  const [studyTo, setStudyTo] = useState<ReturnType<typeof nextStudyStep>>("/consent");
  useEffect(() => { const sync = () => setStudyTo(nextStudyStep()); sync(); return subscribeStudy(sync); }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const user = session?.user;
      if (!user || !active) return;

      // Prefer the profile's display name, fall back to Google metadata, then email.
      let resolved =
        (user.user_metadata?.full_name as string | undefined) ||
        (user.user_metadata?.name as string | undefined) ||
        user.email ||
        "Account";

      const { data: profile } = await supabase
        .from("profiles")
        .select("display_name")
        .eq("id", user.id)
        .maybeSingle();

      if (profile?.display_name) resolved = profile.display_name;
      if (active) setName(resolved);
    })();
    return () => {
      active = false;
    };
  }, []);

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/", replace: true });
  }

  return (
    <div className="flex items-center gap-1.5">
      <span className="flex h-7 items-center gap-1.5 rounded-full px-3 text-[11px] font-semibold text-foreground">
        <span className="grid h-4.5 w-4.5 place-items-center rounded-full bg-ink text-[8px] font-bold text-primary-foreground">
          {(name ?? "A").charAt(0).toUpperCase()}
        </span>
        {name ?? "Account"}
        {role && (
          <span className="rounded-full border border-border px-1.5 py-px text-[9px] font-medium uppercase tracking-wider text-muted-foreground">
            {isResearcher ? "Researcher" : "Participant"}
          </span>
        )}
      </span>
      {/* both roles take the same study flow; researchers also get the dashboard */}
      {role && (
        <Link
          to={studyTo}
          className="flex h-7 items-center gap-1 rounded-full px-3 text-[11px] text-muted-foreground hover:text-foreground"
        >
          <ClipboardList className="h-3.5 w-3.5" /> {isResearcher ? "Try the study" : "My study"}
        </Link>
      )}
      {isResearcher && (
        <Link
          to="/admin"
          className="flex h-7 items-center gap-1 rounded-full px-3 text-[11px] font-semibold text-foreground hover:bg-secondary"
        >
          <FlaskConical className="h-3.5 w-3.5" /> Dashboard
        </Link>
      )}
      <Button
        onClick={signOut}
        variant="ghost"
        size="sm"
        className="h-7 rounded-full px-3 text-[11px] text-muted-foreground shadow-none hover:text-foreground"
      >
        <LogOut className="h-3.5 w-3.5" /> Sign out
      </Button>
    </div>
  );
}
