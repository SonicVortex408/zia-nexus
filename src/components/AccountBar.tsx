import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { LogOut } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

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
    <div className="fixed bottom-5 right-5 z-50 rounded-full bg-ink p-1.5 text-surface shadow-xl">
      <Button onClick={signOut} variant="ghost" className="pill text-surface hover:bg-surface/10 hover:text-surface">
        <LogOut className="h-4 w-4" /> Sign out
      </Button>
    </div>
  );
}
