import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Camera, Check } from "lucide-react";
import { useGazeTracker } from "@/hooks/useGazeTracker";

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

const POINTS = [10, 50, 90].flatMap((y) => [10, 50, 90].map((x) => ({ x, y })));
const CLICKS_PER_POINT = 5;

function Calibrate() {
  const { status, requestCamera } = useGazeTracker();
  const [clicks, setClicks] = useState<number[]>(Array(9).fill(0));
  const done = clicks.every((c) => c >= CLICKS_PER_POINT);

  function hit(i: number) {
    // TODO(core): feed click + screen coords into WebGazer.recordScreenPosition
    setClicks((c) => c.map((v, j) => (j === i ? Math.min(v + 1, CLICKS_PER_POINT) : v)));
  }

  if (status !== "ready") {
    return (
      <main className="grid min-h-screen place-items-center bg-ink px-4 text-surface">
        <div className="glass-dark max-w-md rounded-3xl p-8 text-center">
          <Camera className="mx-auto h-8 w-8" />
          <h1 className="mt-4 text-2xl font-semibold">Allow your webcam</h1>
          <p className="mt-2 text-sm text-surface/60">Video is processed only in your browser and never uploaded.</p>
          {status === "denied" && <p className="mt-3 text-sm text-destructive">Camera access was blocked. Allow it in your browser settings.</p>}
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
      <p aria-live="polite" className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-center text-sm text-surface/60">
        {done ? "Calibration complete." : `Click each dot ${CLICKS_PER_POINT} times while looking at it.`}
        {done && (
          <Link to="/shop" className="pill mt-4 block bg-surface px-6 py-3 font-semibold text-ink">Start shopping</Link>
        )}
      </p>
      {POINTS.map((p, i) => {
        const complete = clicks[i] >= CLICKS_PER_POINT;
        return (
          <button
            key={i}
            onClick={() => hit(i)}
            aria-label={`Calibration point ${i + 1}`}
            className="absolute grid h-8 w-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full transition"
            style={{ left: `${p.x}%`, top: `${p.y}%`, background: complete ? "var(--success)" : `color-mix(in oklab, var(--destructive) ${100 - clicks[i] * 18}%, var(--surface))` }}
          >
            {complete && <Check className="h-4 w-4" />}
          </button>
        );
      })}
    </main>
  );
}
