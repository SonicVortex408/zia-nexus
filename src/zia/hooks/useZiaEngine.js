"use client";
// Connects the pure engine to the browser: gaze bus → AOI hit → engine; layout/CTA measurement; pointer + activity.
import { useEffect, useRef } from "react";
import { gazeBus } from "../lib/gazeBus.js";
import { resolveAOI } from "../lib/aoi.js";
import { createCardSnapper } from "../lib/cardSnap.js";
import { createEngine } from "../lib/engine.js";
import { adaptiveStore } from "../lib/adaptiveStore.js";
import { assistStore } from "../lib/assistStore.js";
import { readLayoutFromDOM, readCTARects } from "../lib/layout.js";
import { track } from "../lib/telemetry.js";
import { uiBus } from "../lib/uiEvents.js";
import { GAZE_CONFIG } from "../lib/config.js";

export function useZiaEngine({ enabled, mode = "adaptive", demo = false, quality = "ok" }) {
  const engineRef = useRef(null);

  useEffect(() => {
    if (!enabled) return;
    const engine = createEngine({ emit: (type, payload, t) => track(type, payload, t), adaptive: adaptiveStore, assist: assistStore, mode });
    engineRef.current = engine;
    engine.setQuality(quality);

    // layout in document coordinates: re-measure on resize and when products change (filters/search)
    const refresh = () => {
      engine.setLayout(readLayoutFromDOM());
      engine.setCTARects(readCTARects());
    };
    let refreshTimer = null;
    const scheduleRefresh = () => {
      clearTimeout(refreshTimer);
      refreshTimer = setTimeout(refresh, 150);
    };
    refresh();
    window.addEventListener("resize", scheduleRefresh);
    const mo = new MutationObserver(scheduleRefresh);
    mo.observe(document.body, { childList: true, subtree: true });

    // gaze → AOI (throttled) → card snapping → engine
    let last = 0;
    const snap = createCardSnapper(GAZE_CONFIG.cardSnap);
    let focusEl = null;
    const liveCards = () => {
      const out = [];
      document.querySelectorAll('[data-aoi-type="product-card"]').forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.bottom > 0 && r.top < window.innerHeight && r.width) out.push({ id: el.getAttribute("data-aoi-id"), left: r.left, top: r.top, right: r.right, bottom: r.bottom, el });
      });
      return out;
    };
    const offGaze = gazeBus.subscribe((s) => {
      if (s.t - last < GAZE_CONFIG.sampleThrottleMs) return;
      last = s.t;
      // AOI from the fixation-stabilised point: noise across a card edge no longer flips the target
      const x = s.fx ?? s.x, y = s.fy ?? s.y;
      const h = resolveAOI(x, y);
      const rawCard = h?.aoiType === "product-card" ? h.aoiId : null;
      const other = !!h && !rawCard;
      const cards = other ? [] : liveCards();
      const cardId = snap.step({ x, y, t: s.t }, rawCard, other, cards);
      const hit = other ? { aoiType: h.aoiType, aoiId: h.aoiId } : cardId ? { aoiType: "product-card", aoiId: cardId } : null;
      // which card the tracker thinks you're on (feedback, both arms)
      const el = cardId ? cards.find((c) => c.id === cardId)?.el ?? null : null;
      if (el !== focusEl) { focusEl?.removeAttribute("data-gaze-focus"); el?.setAttribute("data-gaze-focus", "1"); focusEl = el; }
      engine.onSample({ t: s.t, x: s.x, y: s.y, rawX: s.rawX, rawY: s.rawY, hit });
    });
    const beat = setInterval(() => engine.tick(performance.now()), GAZE_CONFIG.dwell.heartbeatMs);
    const offUI = uiBus.subscribe((e) => engine.onUIEvent(e));

    // activity + pointer (pointer safety is skipped in demo mode: there the mouse IS the gaze)
    const act = (e) => engine.onUIEvent({ type: e.type, t: performance.now() });
    ["click", "scroll", "keydown"].forEach((n) => window.addEventListener(n, act, { passive: true, capture: true }));
    let lastMove = 0;
    const move = (e) => {
      const t = performance.now();
      if (t - lastMove < 30) return;
      lastMove = t;
      engine.onPointer({ t, x: e.clientX + window.scrollX, y: e.clientY + window.scrollY });
    };
    if (!demo) window.addEventListener("pointermove", move, { passive: true });

    return () => {
      offGaze();
      focusEl?.removeAttribute("data-gaze-focus");
      offUI();
      clearInterval(beat);
      clearTimeout(refreshTimer);
      mo.disconnect();
      window.removeEventListener("resize", scheduleRefresh);
      ["click", "scroll", "keydown"].forEach((n) => window.removeEventListener(n, act, { capture: true }));
      window.removeEventListener("pointermove", move);
      engine.dispose(performance.now());
      adaptiveStore.reset();
      engineRef.current = null;
    };
  }, [enabled, mode, demo]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    engineRef.current?.setQuality(quality);
  }, [quality]);

  return engineRef;
}
