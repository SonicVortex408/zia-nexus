import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { LogOut, Crosshair } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export function AccountBar() {
  const navigate = useNavigate();
  const qc = useQueryClient();

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/", replace: true });
  }

  return (
    <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full bg-ink p-1.5 text-surface shadow-xl">
      <Link to="/calibrate" className="pill inline-flex items-center gap-2 px-4 py-2 text-sm hover:bg-surface/10">
        <Crosshair className="h-4 w-4" /> Calibrate
      </Link>
      <button onClick={signOut} className="pill inline-flex items-center gap-2 px-4 py-2 text-sm hover:bg-surface/10">
        <LogOut className="h-4 w-4" /> Sign out
      </button>
    </div>
  );
}
