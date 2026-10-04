"use client";
// ?debug=1 only. Visual debugging for the pipeline as a time series (never shown to participants):
//   • raw WebGazer points (grey) vs Kalman-smoothed trail (blue)
//   • outline of the AOI under the gaze, and the open (revealed) card in green
//   • last fixation visits numbered in order (the scanpath the strategy classifier sees)
//   • a 30 s strip of intent / strategy / quality so state transitions can be read against behaviour
// Draws on one canvas from rAF; gaze samples go into ring buffers, never React state.
import { useEffect, useRef, useState } from "react";
import { gazeBus } from "../../lib/gazeBus.js";
import { subscribeEvents } from "../../lib/telemetry.js";

const TRAIL_MS = 1200;
const STRIP_MS = 30000;
const INTENT_COLOR = { focus: "#22c55e", struggle: "#f59e0b", abandon: "#ef4444", idle: "#64748b", unknown: "#334155" };
const STRATEGY_COLOR = { serial: "#38bdf8", foraging: "#a78bfa", recall: "#f472b6", unknown: "#334155" };
const QUALITY_COLOR = { ok: "#22c55e", poor: "#f59e0b", lost: "#ef4444" };

const cardEl = (id) => (id ? document.querySelector(`[data-aoi-type="product-card"][data-aoi-id="${CSS.escape(id)}"]`) : null);

export function GazeTrailOverlay() {
  const [on, setOn] = useState(false);
  const canvasRef = useRef(null);
  useEffect(() => setOn(new URLSearchParams(window.location.search).get("debug") === "1"), []);

  useEffect(() => {
    if (!on) return;
    const canvas = canvasRef.current;
    const g = canvas.getContext("2d");
    const trail = [];
    const visits = [];
    const series = { intent: [{ t: performance.now(), v: "unknown" }], strategy: [{ t: performance.now(), v: "unknown" }], quality: [{ t: performance.now(), v: "ok" }] };
    let aoiId = null;
    let openId = null;
    let raf = 0;

    const push = (k, v, t) => {
      const s = series[k];
      if (s[s.length - 1].v !== v) s.push({ t, v });
      while (s.length > 1 && t - s[1].t > STRIP_MS) s.shift();
    };
    const offGaze = gazeBus.subscribe((s) => trail.push(s));
    const offEvents = subscribeEvents((e) => {
      if (e.type === "gaze") aoiId = e.aoiId;
      else if (e.type === "aoi_visit" && e.aoiType === "product-card") (visits.push(e.aoiId), visits.length > 8 && visits.shift());
      else if (e.type === "intent") push("intent", e.state, e.t);
      else if (e.type === "strategy") push("strategy", e.label, e.t);
      else if (e.type === "quality") push("quality", e.state, e.t);
      else if (e.type === "ui" && e.action === "expand") openId = e.aoiId;
      else if (e.type === "ui" && (e.action === "collapse" || e.action === "revert") && e.aoiId === openId) openId = null;
    });

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = innerWidth * dpr;
      canvas.height = innerHeight * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const outline = (el, color, label) => {
      if (!el) return;
      const r = el.getBoundingClientRect();
      g.strokeStyle = color;
      g.lineWidth = 2;
      g.strokeRect(r.left, r.top, r.width, r.height);
      if (label) (g.fillStyle = color), (g.font = "11px ui-monospace, monospace"), g.fillText(label, r.left + 4, r.top - 4);
    };
    const strip = (k, colors, y, now) => {
      const s = series[k];
      const w = 300, x0 = innerWidth - w - 16;
      s.forEach((p, i) => {
        const end = i + 1 < s.length ? s[i + 1].t : now;
        const a = Math.max(p.t, now - STRIP_MS);
        if (end <= a) return;
        g.fillStyle = colors[p.v] ?? "#334155";
        g.fillRect(x0 + ((a - (now - STRIP_MS)) / STRIP_MS) * w, y, ((end - a) / STRIP_MS) * w, 8);
      });
      g.fillStyle = "#e2e8f0";
      g.font = "10px ui-monospace, monospace";
      g.fillText(`${k} ${s[s.length - 1].v}`, x0 - 120, y + 8);
    };

    const draw = () => {
      const now = performance.now();
      while (trail.length && now - trail[0].t > TRAIL_MS) trail.shift();
      g.clearRect(0, 0, innerWidth, innerHeight);

      // scanpath: last visits numbered in order
      visits.forEach((id, i) => {
        const el = cardEl(id);
        if (!el) return;
        const r = el.getBoundingClientRect();
        const alpha = 0.35 + (0.65 * (i + 1)) / visits.length;
        g.fillStyle = `rgba(56,189,248,${alpha})`;
        g.beginPath();
        g.arc(r.left + 18, r.top + 18, 11, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = "#0f172a";
        g.font = "bold 11px ui-monospace, monospace";
        g.fillText(String(i + 1), r.left + 14, r.top + 22);
      });
      outline(aoiId ? document.querySelector(`[data-aoi-id="${CSS.escape(aoiId)}"]`) : null, "#38bdf8", aoiId);
      outline(cardEl(openId), "#22c55e", openId ? "revealed" : null);

      // raw vs smoothed
      g.fillStyle = "rgba(148,163,184,0.55)";
      for (const s of trail) if (s.rawX != null) g.fillRect(s.rawX - 2, s.rawY - 2, 4, 4);
      if (trail.length > 1) {
        g.strokeStyle = "rgba(59,130,246,0.85)";
        g.lineWidth = 3;
        g.beginPath();
        trail.forEach((s, i) => (i ? g.lineTo(s.x, s.y) : g.moveTo(s.x, s.y)));
        g.stroke();
        const last = trail[trail.length - 1];
        g.fillStyle = "#3b82f6";
        g.beginPath();
        g.arc(last.x, last.y, 7, 0, Math.PI * 2);
        g.fill();
      }

      g.fillStyle = "rgba(15,23,42,0.85)";
      g.fillRect(innerWidth - 452, 8, 444, 52);
      strip("intent", INTENT_COLOR, 16, now);
      strip("strategy", STRATEGY_COLOR, 30, now);
      strip("quality", QUALITY_COLOR, 44, now);
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      offGaze();
      offEvents();
      window.removeEventListener("resize", resize);
    };
  }, [on]);

  if (!on) return null;
  return <canvas ref={canvasRef} data-gaze-ignore aria-hidden className="pointer-events-none fixed inset-0 z-[60] h-screen w-screen" />;
}
