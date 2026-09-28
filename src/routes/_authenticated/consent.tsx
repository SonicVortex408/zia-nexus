import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { PageShell, btn, card } from "@/components/site/PageShell";
import { simpleMeta } from "@/lib/pages";
import { writeStudy } from "@/lib/study";

export const Route = createFileRoute("/_authenticated/consent")({
  head: () => simpleMeta("Informed consent", "Consent and webcam notice for the NEXUS gaze study."),
  component: Consent,
});

function Consent() {
  const [agree, setAgree] = useState(false);
  const navigate = useNavigate();
  return (
    <PageShell eyebrow="Study · Step 1" title="Informed consent" intro="Please read before taking part in the ZIA gaze study.">
      <div className="grid max-w-3xl gap-4">
        <section className={card}><h2 className="font-semibold text-ink">Why the webcam?</h2><p className="mt-2 text-sm text-ink-muted">Your webcam estimates where you look on screen. Video is processed in your browser and never uploaded.</p></section>
        <section className={card}><h2 className="font-semibold text-ink">What we record</h2><p className="mt-2 text-sm text-ink-muted">Gaze coordinates mapped to page regions, inferred intent, interface changes, task timings, and your survey answers. <Link to="/privacy" className="underline">Privacy details</Link>.</p></section>
        <section className={card}><h2 className="font-semibold text-ink">Your rights</h2><p className="mt-2 text-sm text-ink-muted">Participation is voluntary. You can stop at any time and delete your local data from the debrief page.</p></section>
        <label className="flex items-center gap-3 text-sm text-ink"><input type="checkbox" className="h-5 w-5" checked={agree} onChange={(e) => setAgree(e.target.checked)} />I have read the information above and agree to take part.</label>
        <button className={`${btn} w-fit`} disabled={!agree} onClick={() => { writeStudy({ consentAt: new Date().toISOString() }); navigate({ to: "/participant" }); }}>Continue</button>
      </div>
    </PageShell>
  );
}
