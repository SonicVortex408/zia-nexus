import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageShell, btn, btnOutline, card, input } from "@/components/site/PageShell";
import { simpleMeta } from "@/lib/pages";
import { claimParticipantNumber, formatParticipantId, nextParticipantId, readStudy, writeStudy } from "@/lib/study";
import { assignStudyMode, readStoredStudyMode, useSearchFlag, type StudyMode } from "@/components/seams/StudyMode";
import { useUserRole } from "@/hooks/useUserRole";
import { setParticipant } from "@/zia/lib/runtime.js";
import { clearStudyMode } from "@/zia/lib/studyMode.js";

export const Route = createFileRoute("/_authenticated/participant")({
  head: () => simpleMeta("Participant setup", "Set your participant number and study arm."),
  component: Participant,
});

const numberFrom = (pid: string) => { const m = pid.match(/\d+/); return m ? Math.max(1, parseInt(m[0], 10)) : null; };

function Participant() {
  const [pid, setPid] = useState("");
  const [assigned, setAssigned] = useState<string | null>(null);
  const [mode, setMode] = useState<StudyMode | null>(null);
  const [error, setError] = useState<string | null>(null);
  const urlMode = useSearchFlag("mode");
  const { isResearcher } = useUserRole();
  // researchers can pick the arm to preview and run without a camera; participants are always counterbalanced
  const [armChoice, setArmChoice] = useState<"auto" | StudyMode>("auto");
  const [demo, setDemo] = useState(false);
  const [chosen, setChosen] = useState(false);
  useEffect(() => {
    const existing = readStudy().participantId ?? null;
    // an arm left over from an earlier (e.g. demo) session without a participant must not lock this one
    if (!existing) clearStudyMode(sessionStorage);
    setAssigned(existing);
    setPid(existing ?? nextParticipantId());
    setMode(existing ? readStoredStudyMode() : null);
  }, []);
  const num = numberFrom(pid);
  const confirm = () => {
    setError(null);
    if (!num) return setError("Use a number like P-001.");
    try {
      const id = formatParticipantId(num);
      writeStudy({ participantId: id });
      setParticipant(id);
      claimParticipantNumber(num);
      setPid(id);
      setAssigned(id);
      setChosen(isResearcher && armChoice !== "auto");
      setMode(assignStudyMode(num, { urlMode: isResearcher && armChoice !== "auto" ? armChoice : urlMode, allowOverride: isResearcher }));
    } catch (e) {
      setError(`Could not assign an arm: ${e instanceof Error ? e.message : String(e)}`);
    }
  };
  /** Same browser, next person: fresh study session and arm; recordings and the participant counter are kept. */
  const nextParticipant = () => {
    localStorage.removeItem("nexus.study.v1");
    clearStudyMode(sessionStorage);
    sessionStorage.removeItem("zia:sessionId");
    window.location.assign("/consent");
  };
  return (
    <PageShell eyebrow="Study · Step 2" title="Participant setup">
      <div className={`${card} max-w-xl space-y-4`}>
        <label className="block text-sm font-medium text-ink">Participant number
          <input className={`${input} mt-1`} value={pid} onChange={(e) => setPid(e.target.value)} placeholder="e.g. P-001" disabled={Boolean(assigned && mode)} />
        </label>
        {!(assigned && mode) && <p className="text-xs text-muted-foreground">Suggested automatically as the next number on this machine. Change it only if your participant sheet says otherwise.</p>}
        {isResearcher && !(assigned && mode) && (
          <fieldset className="space-y-2 rounded-xl bg-muted/50 p-3 text-sm">
            <legend className="px-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Researcher options</legend>
            <label className="block text-ink">Study arm
              <select className={`${input} mt-1`} value={armChoice} onChange={(e) => setArmChoice(e.target.value as typeof armChoice)}>
                <option value="auto">Counterbalanced (as participants get it)</option>
                <option value="adaptive">Adaptive: every gaze feature on</option>
                <option value="static">Static: baseline, no adaptations</option>
              </select>
            </label>
            <label className="flex items-center gap-2 text-ink"><input type="checkbox" checked={demo} onChange={(e) => setDemo(e.target.checked)} />Try without a camera (mouse acts as gaze)</label>
            <p className="text-xs text-muted-foreground">Your sessions are labelled as researcher data and left out of the dashboard analysis unless you include them.</p>
          </fieldset>
        )}
        {!(assigned && mode) && <button className={btn} onClick={confirm} disabled={!num}>Assign study arm</button>}
        <p className="text-sm text-ink-muted" aria-live="polite">
          {assigned && mode ? <>Participant <strong className="text-ink">{assigned}</strong> · arm <strong className="text-ink">{mode}</strong> ({chosen ? "chosen by you as researcher" : "counterbalanced"}, locked for this session)</> : "One click assigns this number and its study arm."}
        </p>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <div className="flex flex-wrap items-center gap-3">
          {demo && mode
            ? <button className={btn} onClick={() => window.location.assign("/calibrate?demo=1")}>Continue (no camera)</button>
            : <Link to="/calibrate" className={btn} disabled={!mode}>Continue to calibration</Link>}
          {assigned && mode && <button className={btnOutline} onClick={nextParticipant}>Next participant</button>}
        </div>
      </div>
    </PageShell>
  );
}
