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
  head: () => simpleMeta("Participant number", "Generate your participant number for the study."),
  component: Participant,
});

const numberFrom = (pid: string) => { const m = pid.match(/\d+/); return m ? Math.max(1, parseInt(m[0], 10)) : null; };

/**
 * One step: generate the participant number. The study group (arm) follows from the number (counterbalanced) and is
 * assigned silently: participants are not told which version they get. Researchers see the group and may choose it.
 */
function Participant() {
  const [assigned, setAssigned] = useState<string | null>(null);
  const [mode, setMode] = useState<StudyMode | null>(null);
  const [error, setError] = useState<string | null>(null);
  const urlMode = useSearchFlag("mode");
  const { isResearcher } = useUserRole();
  const [custom, setCustom] = useState("");
  const [armChoice, setArmChoice] = useState<"auto" | StudyMode>("auto");
  const [demo, setDemo] = useState(false);
  const [chosen, setChosen] = useState(false);
  useEffect(() => {
    const existing = readStudy().participantId ?? null;
    // an arm left over from an earlier (e.g. demo) session without a participant must not lock this one
    if (!existing) clearStudyMode(sessionStorage);
    setAssigned(existing);
    let arm = existing ? readStoredStudyMode() : null;
    // a number from before groups were saved with it: restore its counterbalanced group, never a new number
    if (existing && !arm) { const n = numberFrom(existing); if (n) { arm = assignStudyMode(n); writeStudy({ studyMode: arm }); } }
    setMode(arm);
    setCustom(nextParticipantId());
  }, []);
  const ready = Boolean(assigned && mode);

  const generate = () => {
    setError(null);
    // participants always get the next number on this machine; researchers may type one from a participant sheet
    const num = isResearcher ? numberFrom(custom) : numberFrom(nextParticipantId());
    if (!num) return setError("Use a number like P-001.");
    try {
      const id = formatParticipantId(num);
      claimParticipantNumber(num);
      setParticipant(id);
      clearStudyMode(sessionStorage);
      const override = isResearcher && armChoice !== "auto";
      const arm = assignStudyMode(num, { urlMode: override ? armChoice : urlMode, allowOverride: isResearcher });
      writeStudy({ participantId: id, studyMode: arm });
      setChosen(override);
      setAssigned(id);
      setMode(arm);
    } catch (e) {
      setError(`Could not generate a number: ${e instanceof Error ? e.message : String(e)}`);
    }
  };
  /** Same browser, next person: fresh study session and number; recordings and the counter are kept. */
  const nextParticipant = () => {
    localStorage.removeItem("nexus.study.v1");
    clearStudyMode(sessionStorage);
    sessionStorage.removeItem("zia:sessionId");
    // the next person agrees to the consent form themselves
    window.location.assign("/consent");
  };

  return (
    <PageShell eyebrow="Study · Step 2" title="Your participant number">
      <div className={`${card} max-w-xl space-y-4`}>
        {ready ? (
          <div className="rounded-2xl bg-muted/60 p-5 text-center" aria-live="polite">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Participant number</p>
            <p className="mt-1 font-mono text-4xl font-bold tracking-wider text-ink">{assigned}</p>
            <p className="mt-2 text-sm text-ink-muted">Write this on your participant sheet. You need it if you later want your data removed.</p>
            {isResearcher && <p className="mt-3 text-xs text-ink-muted">Group: <strong className="text-ink">{mode}</strong> ({chosen ? "chosen by you" : "counterbalanced by number"}) · hidden from participants</p>}
          </div>
        ) : (
          <>
            <p className="text-sm text-ink-muted">Each person taking part gets their own number. It keeps your recording anonymous: your name and email are never attached to it.</p>
            {isResearcher && (
              <fieldset className="space-y-2 rounded-xl bg-muted/50 p-3 text-sm">
                <legend className="px-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Researcher options</legend>
                <label className="block text-ink">Participant number
                  <input className={`${input} mt-1`} value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="e.g. P-001" />
                </label>
                <label className="block text-ink">Study group
                  <select className={`${input} mt-1`} value={armChoice} onChange={(e) => setArmChoice(e.target.value as typeof armChoice)}>
                    <option value="auto">Counterbalanced by number (as participants get it)</option>
                    <option value="adaptive">Adaptive: every gaze feature on</option>
                    <option value="static">Static: baseline, no adaptations</option>
                  </select>
                </label>
                <label className="flex items-center gap-2 text-ink"><input type="checkbox" checked={demo} onChange={(e) => setDemo(e.target.checked)} />Try without a camera (mouse acts as gaze)</label>
                <p className="text-xs text-muted-foreground">Your sessions are labelled as researcher data and left out of the dashboard analysis unless you include them.</p>
              </fieldset>
            )}
            <button className={btn} onClick={generate}>Generate participant number</button>
          </>
        )}
        {error && <p className="text-sm text-destructive">{error}</p>}
        <div className="flex flex-wrap items-center gap-3">
          {demo && ready
            ? <button className={btn} onClick={() => window.location.assign("/calibrate?demo=1")}>Continue (no camera)</button>
            : ready && <Link to="/calibrate" className={btn}>Continue to calibration</Link>}
          {ready && <button className={btnOutline} onClick={nextParticipant}>Next participant</button>}
        </div>
      </div>
    </PageShell>
  );
}
