"use client";
import { useEffect, useRef, useState } from "react";
import { subscribeEvents } from "../../lib/telemetry.js";

/** ?debug=1 only. Reads the event stream; writes to the DOM directly (no React state per event). */
export function GazeDebugBar() {
  const [on, setOn] = useState(false);
  const ref = useRef(null);
  useEffect(() => setOn(new URLSearchParams(window.location.search).get("debug") === "1"), []);

  useEffect(() => {
    if (!on) return;
    const s = { gaze: "–", quality: "ok", intent: "–", strategy: "–", gate: "–", morph: "–" };
    let lastPaint = 0;
    const paint = () => {
      if (ref.current) ref.current.textContent = Object.entries(s).map(([k, v]) => `${k.padEnd(8)} ${v}`).join("\n");
    };
    return subscribeEvents((e) => {
      if (e.type === "gaze") s.gaze = `(${e.x},${e.y}) raw(${e.raw?.x},${e.raw?.y}) ${e.aoiId ?? "—"}`;
      if (e.type === "intent") s.intent = e.state;
      if (e.type === "quality") s.quality = `${e.state}${e.reasons?.length ? ` (${e.reasons.join(",")})` : ""}`;
      if (e.type === "strategy") s.strategy = `${e.label}${e.held ? " (held)" : ""} ${(e.confidence ?? 0).toFixed(2)}`;
      if (e.type === "gate") s.gate = `${e.cardId} ${e.action}/${e.reason}${e.wouldReveal ? " (would reveal)" : ""}`;
      if (e.type === "ui" && ["expand", "collapse", "revert"].includes(e.action)) s.morph = `${e.aoiId} ${e.action} ${e.reason}`;
      if (e.t - lastPaint > 200) ((lastPaint = e.t), paint());
    });
  }, [on]);

  if (!on) return null;
  return (
    <pre ref={ref} data-gaze-ignore className="pointer-events-none fixed bottom-4 right-4 z-50 rounded-lg border border-slate-700 bg-slate-900/90 p-3 font-mono text-[11px] leading-4 text-white">
      waiting…
    </pre>
  );
}
