import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { PageShell, btn, card } from "@/components/site/PageShell";
import { FICTIONAL_NOTICE, siteContent } from "@/config/siteContent";
import { simpleMeta } from "@/lib/pages";
import { writeStudy } from "@/lib/study";

export const Route = createFileRoute("/_authenticated/consent")({
  head: () => simpleMeta("Informed consent", "Consent and webcam notice for the NEXUS gaze study."),
  component: Consent,
});

const section = (h: string, body: React.ReactNode) => (
  <section className={card}><h2 className="font-semibold text-ink">{h}</h2><div className="mt-2 space-y-2 text-sm text-ink-muted">{body}</div></section>
);

function Consent() {
  const [agree, setAgree] = useState(false);
  const navigate = useNavigate();
  return (
    <PageShell eyebrow="Study · Step 1" title="Informed consent" intro={`Please read before taking part in the ZIA gaze study. ${FICTIONAL_NOTICE}`}>
      <div className="grid max-w-3xl gap-4">
        {section("Why the webcam?", <p>Your webcam estimates where you look on screen. Video is processed in your browser and is never uploaded or saved.</p>)}
        {section("Exactly what we record", (
          <ul className="list-disc space-y-1 pl-5">
            <li>Gaze coordinates (estimated x/y points on screen)</li>
            <li>Timestamps for each sample and event</li>
            <li>Interactions: clicks, page visits, cart actions and interface changes</li>
            <li>Search queries you submit (not individual keystrokes)</li>
            <li>Your survey answers and task times</li>
          </ul>
        ))}
        {section("Where it is stored", (
          <>
            <p><strong className="text-ink">In this browser:</strong> all of the data above — including every gaze sample — stays in this browser's local storage. Gaze data is never sent to our servers, and you can export or delete it at any time.</p>
            <p><strong className="text-ink">On our server:</strong> your sign-in account (name, email and profile picture from Google), your study group and your calibration date.</p>
          </>
        ))}
        {section("How long it is kept", <p>Local data stays in this browser until you delete it. Account data is kept for: {siteContent.dataRetention}.</p>)}
        {section("How to withdraw", (
          <p>Participation is voluntary and you can stop at any time. On the thank-you page you can <strong className="text-ink">download my data</strong> and <strong className="text-ink">delete my data</strong>, which clears the local recordings, your study session and study state from this browser. To remove your account data, contact the researcher below.</p>
        ))}
        {section("Contact and ethics", (
          <>
            <p>Researcher contact: <strong className="text-ink">{siteContent.researcherEmail}</strong></p>
            <p>Institution: {siteContent.institutionName}</p>
            <p>Ethics reference: {siteContent.ethicsReference}</p>
            <p><Link to="/privacy" className="underline">Privacy details</Link></p>
          </>
        ))}
        <label className="flex items-center gap-3 text-sm text-ink"><input type="checkbox" className="h-5 w-5" checked={agree} onChange={(e) => setAgree(e.target.checked)} />I have read the information above and agree to take part.</label>
        <button className={`${btn} w-fit`} disabled={!agree} onClick={() => { writeStudy({ consentAt: new Date().toISOString() }); navigate({ to: "/participant" }); }}>Continue</button>
      </div>
    </PageShell>
  );
}
