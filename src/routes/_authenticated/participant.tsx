import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageShell, btn, btnOutline, card, input } from "@/components/site/PageShell";
import { simpleMeta } from "@/lib/pages";
import { readStudy, writeStudy } from "@/lib/study";
import { assignStudyMode, readStoredStudyMode, useSearchFlag, type StudyMode } from "@/components/seams/StudyMode";
import { useUserRole } from "@/hooks/useUserRole";
import { setParticipant } from "@/zia/lib/runtime.js";

export const Route = createFileRoute("/_authenticated/participant")({
  head: () => simpleMeta("Participant setup", "Set your participant number and study arm."),
  component: Participant,
});

const numberFrom = (pid: string) => { const m = pid.match(/\d+/); return m ? Math.max(1, parseInt(m[0], 10)) : null; };

function Participant() {
  const [pid, setPid] = useState("");
  const [mode, setMode] = useState<StudyMode | null>(null);
  const urlMode = useSearchFlag("mode");
  const role = useUserRole();
  const isResearcher = (typeof role === "string" ? role : (role as { role?: string } | null)?.role) === "researcher";
  useEffect(() => { setPid(readStudy().participantId ?? ""); setMode(readStoredStudyMode()); }, []);
  const num = numberFrom(pid);
  const confirm = () => {
    if (!num) return;
    const id = pid.trim();
    writeStudy({ participantId: id });
    setParticipant(id);
    setMode(assignStudyMode(num, { urlMode, allowOverride: isResearcher }));
  };
  return (
    <PageShell eyebrow="Study · Step 2" title="Participant setup">
      <div className={`${card} max-w-xl space-y-4`}>
        <label className="block text-sm font-medium text-ink">Participant number<input className={`${input} mt-1`} value={pid} onChange={(e) => setPid(e.target.value)} placeholder="e.g. P-001" /></label>
        <button className={btnOutline} onClick={confirm} disabled={!num || Boolean(mode)}>Assign study arm</button>
        <p className="text-sm text-ink-muted">{mode ? <>Session mode: <strong className="text-ink">{mode}</strong> (counterbalanced, locked for this session)</> : "Enter a number (e.g. P-001) to be assigned an arm."}</p>
        <Link to="/calibrate" className={btn} disabled={!mode}>Continue to calibration</Link>
      </div>
    </PageShell>
  );
}
