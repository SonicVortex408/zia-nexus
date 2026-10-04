"use client";
// Browser adapter for lib/quality: gazeBus samples + webcam frame luminance → 'ok' | 'poor' | 'lost'.
// Every change is logged as a `quality` event so failure modes (e.g. the 50 lux stress test) are in the corpus.
import { useEffect, useState } from "react";
import { gazeBus } from "../lib/gazeBus.js";
import { createQualityMonitor, faceBox, headChange, meanLuma } from "../lib/quality.js";
import { track } from "../lib/telemetry.js";
import { GAZE_CONFIG } from "../lib/config.js";

const VIDEO_ID = "webgazerVideoFeed";

export function useSignalQuality({ enabled, demo = false }) {
  const [state, setState] = useState({ state: "ok", reasons: [] });

  useEffect(() => {
    if (!enabled || demo) return; // demo: the mouse is the gaze, there is no signal to judge
    const cfg = GAZE_CONFIG.quality;
    const monitor = createQualityMonitor(cfg);
    const off = gazeBus.subscribe((s) =>
      monitor.feed({ t: s.t, x: s.x, y: s.y, rawX: s.rawX, rawY: s.rawY, vw: window.innerWidth, vh: window.innerHeight })
    );

    const canvas = document.createElement("canvas");
    canvas.width = 32;
    canvas.height = 24;
    const g = canvas.getContext("2d", { willReadFrequently: true });
    const sampleLuma = () => {
      const v = document.getElementById(VIDEO_ID);
      if (!g || !v || v.readyState < 2) return;
      try {
        g.drawImage(v, 0, 0, canvas.width, canvas.height);
        monitor.setLuma(meanLuma(g.getImageData(0, 0, canvas.width, canvas.height).data));
      } catch {
        monitor.setLuma(null);
      }
    };
    // head pose: baseline = the face position at the end of calibration (this hook starts right then)
    let baseFace = null;
    const sampleHead = () => {
      try {
        const box = faceBox(window.webgazer?.getTracker?.()?.getPositions?.());
        if (!box) return monitor.setHead(null);
        if (!baseFace) baseFace = box;
        monitor.setHead(headChange(baseFace, box));
      } catch {
        monitor.setHead(null);
      }
    };
    const lumaTimer = setInterval(() => { sampleLuma(); sampleHead(); }, cfg.lumaEveryMs);

    const evalTimer = setInterval(() => {
      const r = monitor.evaluate(performance.now());
      if (!r.changed) return;
      track("quality", {
        state: r.state, prev: r.prev, reasons: r.reasons,
        metrics: { ...r.metrics, rateHz: +r.metrics.rateHz.toFixed(1), offscreen: +r.metrics.offscreen.toFixed(2), luma: r.metrics.luma == null ? null : Math.round(r.metrics.luma) },
      });
      setState({ state: r.state, reasons: r.reasons });
    }, cfg.evalEveryMs);

    return () => {
      off();
      clearInterval(lumaTimer);
      clearInterval(evalTimer);
      setState({ state: "ok", reasons: [] });
    };
  }, [enabled, demo]);

  return state;
}
