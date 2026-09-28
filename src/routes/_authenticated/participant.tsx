import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageShell, btn, btnOutline, card, input } from "@/components/site/PageShell";
import { supabase } from "@/integrations/supabase/client";
import { simpleMeta } from "@/lib/pages";
import { readStudy, writeStudy } from "@/lib/study";
import { assignStudyMode, readStoredStudyMode, useSearchFlag, type StudyMode } from "@/components/seams/StudyMode";

export const Route = createFileRoute("/_authenticated/participant")({
  head: () => simpleMeta("Participant setup", "Set your participant ID and study group."),
  component: Participant,
});

function Participant() {
  const { user } = Route.useRouteContext();
  const [pid, setPid] = useState("");
  const [group, setGroup] = useState<string | null>(null);
  const [mode, setMode] = useState<StudyMode | null>(null);
  const urlMode = useSearchFlag("mode");
  useEffect(() => {
    setPid(readStudy().participantId ?? "");
    void supabase.from("profiles").select("study_group").eq("id", user.id).maybeSingle().then(({ data }) => {
      const g = data?.study_group ?? null;
      setGroup(g);
      // ?mode= applies only here, and only on first assignment in this session.
      const requested: StudyMode = urlMode === "static" || urlMode === "adaptive" ? urlMode : g === "baseline" ? "static" : "adaptive";
      setMode(readStoredStudyMode() ?? assignStudyMode(requested));
    });
  }, [user.id, urlMode]);
  const generate = () => setPid(`P-${Math.random().toString(36).slice(2, 7).toUpperCase()}`);
  return (
    <PageShell eyebrow="Study · Step 2" title="Participant setup">
      <div className={`${card} max-w-xl space-y-4`}>
        <label className="block text-sm font-medium text-ink">Participant ID<input className={`${input} mt-1`} value={pid} onChange={(e) => setPid(e.target.value)} placeholder="e.g. P-001" /></label>
        <button className={btnOutline} onClick={generate}>Generate ID</button>
        <p className="text-sm text-ink-muted">Assigned group: <strong className="text-ink">{group === "baseline" ? "Static baseline" : group === "adaptive" ? "Adaptive ZIA" : "Loading…"}</strong>{mode && <> · Session mode: <strong className="text-ink">{mode}</strong> (locked for this session)</>}</p>
        <Link to="/calibrate" className={btn} disabled={!pid.trim()} onClick={() => writeStudy({ participantId: pid.trim() })}>Continue to calibration</Link>
      </div>
    </PageShell>
  );
}
