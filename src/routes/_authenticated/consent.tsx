import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { PageShell, btn, card } from "@/components/site/PageShell";
import { FICTIONAL_NOTICE, siteContent } from "@/config/siteContent";
import { simpleMeta } from "@/lib/pages";
import { CONSENT_VERSION, hasCurrentConsent, readStudy, writeStudy } from "@/lib/study";
import { useUserRole } from "@/hooks/useUserRole";
import { track } from "@/zia/lib/telemetry.js";

export const Route = createFileRoute("/_authenticated/consent")({
  head: () => simpleMeta("Informed consent", "Consent and webcam notice for the NEXUS gaze study."),
  component: Consent,
});

const section = (h: string, body: React.ReactNode) => (
  <section className={card}><h2 className="font-semibold text-ink">{h}</h2><div className="mt-2 space-y-2 text-sm text-ink-muted">{body}</div></section>
);

const AGREEMENTS = [
  { id: "read", text: "I have read the information above, had the chance to ask questions, and agree to take part." },
  { id: "camera", text: "I agree to my webcam being used in this browser to estimate where I look. I understand the video is not saved or uploaded." },
  { id: "upload", text: "I agree to my recording (the data listed above, never video) being uploaded to the study database, linked to my participant number and sign-in account, where only researchers can read it." },
  { id: "adaptive", text: "I understand the shop may change based on where I look, and that I can turn this off, skip anything, or stop at any time without giving a reason." },
] as const;

function Consent() {
  const { isResearcher, role } = useUserRole();
  const [agreed, setAgreed] = useState<Record<string, boolean>>({});
  const navigate = useNavigate();
  const prior = readStudy();
  const outdated = Boolean(prior.consentAt) && !hasCurrentConsent(prior);
  const all = AGREEMENTS.every((a) => agreed[a.id]);
  const accept = () => {
    writeStudy({ consentAt: new Date().toISOString(), consentVersion: CONSENT_VERSION, consentRole: role ?? "participant" });
    track("session", { action: "consent", consentVersion: CONSENT_VERSION });
    navigate({ to: prior.participantId ? (prior.calibratedAt ? "/task" : "/calibrate") : "/participant" });
  };
  return (
    <PageShell eyebrow={`Study · Step 1 · consent v${CONSENT_VERSION}`} title="Informed consent" intro={`Please read before taking part in the ZIA gaze study. ${FICTIONAL_NOTICE}`}>
      <div className="grid max-w-3xl gap-4">
        {outdated && (
          <p role="status" className="rounded-xl bg-brand-subtle p-4 text-sm text-ink ring-1 ring-brand/20">The study has new features since you last agreed, so this form has changed. Please read it again and confirm.</p>
        )}
        {isResearcher && (
          <p role="note" className="rounded-xl bg-muted p-4 text-sm text-ink">
            <strong>You are signed in as a researcher.</strong> You take exactly the same study and see the same features as participants (on the setup page you can also pick a study group or try it without a camera). Your sessions are labelled <em>researcher</em> and left out of the dashboard analysis unless you include them.
          </p>
        )}

        {section("What the study is about", (
          <>
            <p>We are testing whether an online shop that reacts to where you look helps people decide with less effort. You will do a few short shopping tasks in a fictional store, then answer a 10-question survey about how easy it was.</p>
            <p>There are two versions: an <strong className="text-ink">adaptive</strong> shop that changes based on your gaze, and a <strong className="text-ink">standard</strong> shop that does not. Your participant number decides which one you get, so both groups have similar numbers of people. Nothing you buy is real and no money is involved.</p>
          </>
        ))}

        {section("What the webcam does", (
          <>
            <p>Software running in your browser (WebGazer) looks at your face and eyes in the camera image to estimate where you are looking on the screen. <strong className="text-ink">The video is never uploaded, saved or seen by anyone.</strong></p>
            <p>First you look at a series of dots so it can learn your eyes (calibration), followed by a short accuracy check. A small camera preview is shown only during calibration, so you can check your face is visible.</p>
            <p>To keep tracking reliable, the browser also works out from the camera image where your face is, how big it appears (to notice if you moved since calibration) and how bright the room is. Only these numbers are kept, never the image.</p>
            <p>The first time it starts, your browser downloads the face-tracking model from Google's servers. This is a one-way download; no camera images are sent.</p>
          </>
        ))}

        {section("What may change on screen (adaptive shop only)", (
          <>
            <ul className="list-disc space-y-1 pl-5">
              <li>A product you look at for about a second may open to show its details. If you close it, it stays closed.</li>
              <li>If your eyes go back and forth between two to four products, a side-by-side comparison may appear.</li>
              <li>Looking at a price for a while may show how it compares with similar products, plus shipping and returns.</li>
              <li>If you look over the filters without choosing one, a one-tap filter may be suggested.</li>
              <li>When you open a page, products like the ones you looked at may be listed first (a link puts back the default order).</li>
              <li>If you read a product's details for a while, the text may get larger.</li>
              <li>In your cart, looking at an item may open a 3D view with full specs and a price history chart. The price history is made-up sample data.</li>
              <li>If you pause, leave the tab, or hesitate at checkout, a short recap of what you were looking at or what you are getting may appear.</li>
            </ul>
            <p>A <strong className="text-ink">"Why did this change?"</strong> panel lists every change and the reason for it. A circle on screen shows where the tracker thinks you are looking, and a faint outline shows which product it thinks you are on.</p>
            <p>All product facts come from the fictional catalog. There are no countdowns, invented "only 1 left" messages or other pressure. In the standard shop none of these changes happen, but the same data is recorded.</p>
          </>
        ))}

        {section("Exactly what we record", (
          <>
            <ul className="list-disc space-y-1 pl-5">
              <li>Gaze coordinates (estimated x/y points on screen) and which product or area they fall on</li>
              <li>Timestamps for each sample and event</li>
              <li>Interactions: clicks, page visits, filters and sorting, comparisons, cart and checkout steps</li>
              <li>Each change the shop made, the reason, and whether you used or dismissed it</li>
              <li>Search queries you submit (not individual keystrokes)</li>
              <li>Tracking quality: calibration accuracy, whether your face was found, lighting level, head movement</li>
              <li>Your task times and answers, and your survey answers</li>
              <li>Your study group, participant number, whether you are a participant or researcher, and any settings you change (for example turning adaptive features off)</li>
            </ul>
            <p><strong className="text-ink">Not recorded:</strong> video, photos, audio, what you type letter by letter, or anything outside this website.</p>
          </>
        ))}

        {section("Where it is stored", (
          <>
            <p><strong className="text-ink">Study database:</strong> while you take part, your recording (everything listed above, never video or images) is uploaded every few seconds to the study's database (Supabase), so the researcher can analyse sessions from every lab computer in one place. It is linked to your participant number and your sign-in account. Only researchers can read it; other participants cannot.</p>
            <p><strong className="text-ink">In this browser:</strong> a copy of the recording is also kept in this browser, so the thank-you page can show you a summary. A few working notes (products you compared or looked at, the list of changes shown to you) are kept only until you close the tab.</p>
            <p><strong className="text-ink">Your account:</strong> your sign-in account (name, email and profile picture from Google) and your role are stored on the same server. Analysis uses participant numbers, not names or emails.</p>
            <p>Recordings made before you agreed to this version of the form are not uploaded.</p>
          </>
        ))}

        {section("Your choices while taking part", (
          <ul className="list-disc space-y-1 pl-5">
            <li>Stop at any time, skip any task, or close any suggestion.</li>
            <li>Turn the adaptive features off in <Link to="/settings" className="underline">Accessibility settings</Link>, where you can also choose larger text and larger buttons. If you turn adaptive features off, your session is set aside from the comparison. There is no penalty.</li>
            <li>Recalibrate if the tracking feels off, or use <Link to="/webcam-fallback" className="underline">“Camera not working?”</Link>.</li>
          </ul>
        ))}

        {section("Risks and benefits", (
          <p>The risks are minimal: looking at calibration dots and a screen can tire your eyes, so take a break whenever you like. There is no direct benefit to you. At the end you can see a summary of where your attention went.</p>
        ))}

        {section("How long it is kept", <p>The uploaded recording and your account data are kept for: {siteContent.dataRetention}. The copy in this browser stays until you delete it.</p>)}

        {section("How to withdraw", (
          <p>Taking part is voluntary. On the thank-you page (also under <Link to="/debrief" className="underline">My study data</Link> in your account) you can <strong className="text-ink">download my data</strong> and <strong className="text-ink">delete my data</strong>. That deletes your uploaded recording from the study database and clears the copy, your study session and study state from this browser. To remove your account, or data already included in a finished analysis, contact the researcher below and quote your participant number.</p>
        ))}

        {section("Contact and ethics", (
          <>
            <p>Researcher contact: <strong className="text-ink">{siteContent.researcherEmail}</strong></p>
            <p>Institution: {siteContent.institutionName}</p>
            <p>Ethics reference: {siteContent.ethicsReference}</p>
            <p><Link to="/privacy" className="underline">Privacy details</Link></p>
          </>
        ))}

        <fieldset className={`${card} space-y-3`}>
          <legend className="sr-only">Consent</legend>
          {AGREEMENTS.map((a) => (
            <label key={a.id} className="flex items-start gap-3 text-sm text-ink">
              <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0" checked={!!agreed[a.id]} onChange={(e) => setAgreed((s) => ({ ...s, [a.id]: e.target.checked }))} />
              {a.text}
            </label>
          ))}
        </fieldset>
        <button className={`${btn} w-fit`} disabled={!all} onClick={accept}>I agree, continue</button>
      </div>
    </PageShell>
  );
}
