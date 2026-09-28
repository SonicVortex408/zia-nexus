import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { readStudy } from "@/lib/study";
import { Camera } from "lucide-react";
import { useGazeTracker } from "@/hooks/useGazeTracker";
import { CalibrationGrid } from "@/components/site/CalibrationGrid";
import { CLICKS_PER_POINT, type CapturedSample } from "@/lib/calibration";

export const Route = createFileRoute("/_authenticated/calibrate")({
  head: () => ({
    meta: [
      { title: "Calibrate — Nexus" },
      { name: "description", content: "Nine-point gaze calibration for the Nexus adaptive marketplace." },
      { property: "og:title", content: "Calibrate — Nexus" },
      { property: "og:description", content: "Calibrate your webcam gaze tracking." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Calibrate,
});

/** TODO(core): forward samples to WebGazer.recordScreenPosition. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function onPointCaptured(_sample: CapturedSample) {
  // LOGIC-SEAM: WebGazer — call webgazer.recordScreenPosition(_sample.clientX, _sample.clientY, "click") here.
}

function Calibrate() {
  const { status, requestCamera } = useGazeTracker();
  const [done, setDone] = useState(false);
  const [round, setRound] = useState(0);
  const [consented, setConsented] = useState<boolean | null>(null);
  useEffect(() => setConsented(Boolean(readStudy().consentAt)), []);

  if (consented === null) return <main className="min-h-screen bg-ink" />;
  if (!consented) {
    return (
      <main className="grid min-h-screen place-items-center bg-ink px-4 text-surface">
        <div className="glass-dark max-w-md rounded-3xl p-8 text-center">
          <h1 className="text-2xl font-semibold">Consent needed first</h1>
          <p className="mt-2 text-sm text-surface/60">Please read and accept the consent form before calibrating.</p>
          <Link to="/consent" className="pill mt-6 inline-block bg-surface px-6 py-3 font-semibold text-ink">Read consent form</Link>
        </div>
      </main>
    );
  }

  if (status !== "ready") {
    return (
      <main className="grid min-h-screen place-items-center bg-ink px-4 text-surface">
        <div className="glass-dark max-w-md rounded-3xl p-8 text-center">
          <Camera className="mx-auto h-8 w-8" />
          <h1 className="mt-4 text-2xl font-semibold">Allow your webcam</h1>
          <p className="mt-2 text-sm text-surface/60">Video is processed only in your browser and never uploaded.</p>
          {status === "denied" && <p className="mt-3 text-sm text-destructive">Camera access was blocked. <Link to="/webcam-fallback" className="underline">See your options</Link>.</p>}
          <button onClick={requestCamera} className="pill mt-6 bg-surface px-6 py-3 font-semibold text-ink">
            {status === "requesting" ? "Waiting…" : "Enable camera"}
          </button>
          <Link to="/shop" className="mt-4 block text-sm text-surface/50 hover:text-surface">Skip for now</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="relative min-h-screen bg-ink text-surface">
      <div aria-live="polite" className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-center text-sm text-surface/60">
        {done ? "Calibration complete." : `Click each dot ${CLICKS_PER_POINT} times while looking at it.`}
        {done && (
          <div className="mt-4 flex flex-col gap-2">
            <Link to="/task" className="pill block bg-surface px-6 py-3 font-semibold text-ink">Start tasks</Link>
            <button onClick={() => { setDone(false); setRound((r) => r + 1); }} className="text-surface/60 underline">Re-calibrate</button>
          </div>
        )}
      </div>
      <CalibrationGrid key={round} onPointCaptured={onPointCaptured} onComplete={() => setDone(true)} />
    </main>
  );
}
