"use client";
// Participant-visible gaze pointer: a transparent "bubble" with a black outline (white halo for dark backgrounds).
// Its diameter reflects calibration accuracy (≈ the area the gaze could really be in), so it never over-promises.
// Follows the fixation-stabilised point (lib/gazeCorrection) with time-based easing in rAF; never React state per
// sample. Hidden with ?bubble=0.
// Note for the study: a visible gaze cursor can change where people look — keep it identical across both arms,
// or switch it off with ?bubble=0 for the formal sessions and mention the choice in the method section.
import { useEffect, useRef, useState } from "react";
import { gazeBus } from "../../lib/gazeBus.js";

const KEY = "zia:bubble";

export function GazeBubble({ errorPx = 60, quality = "ok" }) {
  const ref = useRef(null);
  const [on, setOn] = useState(false);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("bubble");
    try {
      if (q === "0" || q === "1") sessionStorage.setItem(KEY, q);
      setOn(sessionStorage.getItem(KEY) !== "0");
    } catch {
      setOn(q !== "0");
    }
  }, []);

  useEffect(() => {
    if (!on) return;
    let target = null;
    let pos = null;
    let lastT = 0;
    let raf = 0;
    let prevFrame = performance.now();
    const off = gazeBus.subscribe((s) => {
      target = { x: s.fx ?? s.x, y: s.fy ?? s.y, fixating: !!s.fixating }; // fixation-stabilised point
      lastT = performance.now();
    });
    const step = () => {
      const el = ref.current;
      const now = performance.now();
      const dt = Math.min(100, now - prevFrame);
      prevFrame = now;
      if (el && target) {
        // frame-rate independent easing: calm while fixating, quicker on a real eye jump
        const k = 1 - Math.exp(-dt / (target.fixating ? 160 : 90));
        pos = pos ? { x: pos.x + (target.x - pos.x) * k, y: pos.y + (target.y - pos.y) * k } : { x: target.x, y: target.y };
        el.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0) translate(-50%, -50%)`;
        el.style.opacity = performance.now() - lastT > 600 ? "0.25" : "1"; // fades while no fresh samples
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => {
      off();
      cancelAnimationFrame(raf);
    };
  }, [on]);

  if (!on) return null;
  const d = Math.round(Math.min(140, Math.max(44, (errorPx || 60) * 1.2)));
  return (
    <div
      ref={ref}
      data-gaze-ignore
      aria-hidden
      className="pointer-events-none fixed left-0 top-0 z-[90] rounded-full transition-[width,height,opacity] duration-300"
      style={{
        width: d,
        height: d,
        opacity: 0,
        border: "2px solid rgba(0,0,0,0.85)",
        boxShadow: "0 0 0 1.5px rgba(255,255,255,0.85), inset 0 0 0 1px rgba(255,255,255,0.5)",
        background: quality === "ok" ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.06)",
        borderStyle: quality === "ok" ? "solid" : "dashed",
        willChange: "transform",
      }}
    >
      <span className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-black/80 ring-1 ring-white/80" />
    </div>
  );
}
