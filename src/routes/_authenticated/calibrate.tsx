import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { hasCurrentConsent, readStudy } from "@/lib/study";
import { Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import { requestCalibrationStart } from "@/lib/study";

export const Route = createFileRoute("/_authenticated/calibrate")({
  head: () => ({
    meta: [
      { title: "Calibrate — Nexus" },
      { name: "description", content: "Nine-point gaze calibration with an accuracy check for the Nexus adaptive marketplace." },
      { property: "og:title", content: "Calibrate — Nexus" },
      { property: "og:description", content: "Calibrate your webcam gaze tracking." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Calibrate,
});

/** Consent gate + instructions. The calibration dots and 5-dot accuracy check are drawn by ZiaRuntime (root layout). */
function Calibrate() {
  const [consented, setConsented] = useState<boolean | null>(null);
  useEffect(() => setConsented(hasCurrentConsent(readStudy())), []);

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

  return (
    <main className="grid min-h-screen place-items-center bg-ink px-4 text-surface">
      <div className="glass-dark max-w-md rounded-3xl p-8 text-center">
        <Camera className="mx-auto h-8 w-8" />
        <h1 className="mt-4 text-2xl font-semibold">Calibrate your gaze</h1>
        <p className="mt-2 text-sm text-surface/60">Allow the webcam when asked. Video is processed only in your browser and never uploaded.</p>
        <p className="mt-2 text-sm text-surface/60">Look at each dot and click it. A short accuracy check follows; you'll move to the tasks automatically.</p>
        <Button onClick={requestCalibrationStart} className="pill mt-6 bg-surface px-6 py-3 font-semibold text-ink hover:bg-surface/90">
          Start calibration
        </Button>
        <Link to="/webcam-fallback" className="mt-4 block text-sm text-surface/50 hover:text-surface">Camera not working?</Link>
      </div>
    </main>
  );
}
