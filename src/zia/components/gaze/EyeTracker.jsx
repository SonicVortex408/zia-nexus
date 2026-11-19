"use client";

import { BubbleToggle } from "./GazeBubble.jsx";
import React, { useEffect, useRef, useState } from "react";
import { GazeSmoother } from "../../lib/kalman.js";
import { gazeBus } from "../../lib/gazeBus.js";
import { GAZE_CONFIG } from "../../lib/config.js";
import { IDENTITY, applyCorrection, chooseCorrection, createDriftCorrector, createFixationStabilizer } from "../../lib/gazeCorrection.js";
import { track } from "../../lib/telemetry.js";

const CDN_SRC = "https://cdn.jsdelivr.net/npm/webgazer@3.3.0/dist/webgazer.min.js";
const LOCAL_SRC = "/webgazer.min.js"; // self-host this file in /public
const WEBGAZER_DOM_IDS = ["webgazerVideoContainer", "webgazerFaceOverlay", "webgazerFaceFeedbackBox", "webgazerGazeDot"];

const CALIBRATION_POINTS = [
  { id: 1, style: { top: "10%", left: "10%" } },
  { id: 2, style: { top: "10%", left: "50%", transform: "translateX(-50%)" } },
  { id: 3, style: { top: "10%", right: "10%" } },
  { id: 4, style: { top: "50%", left: "10%", transform: "translateY(-50%)" } },
  { id: 5, style: { top: "50%", left: "50%", transform: "translate(-50%, -50%)" } },
  { id: 6, style: { top: "50%", right: "10%", transform: "translateY(-50%)" } },
  { id: 7, style: { bottom: "10%", left: "10%" } },
  { id: 8, style: { bottom: "10%", left: "50%", transform: "translateX(-50%)" } },
  { id: 9, style: { bottom: "10%", right: "10%" } },
];

// 13 dots, 5 levels per axis out to the screen edges: needed to measure (and correct) edge compression.
const EDGE_SNAP_PX = 80;
const VALIDATION_POINTS = [
  { xPct: 50, yPct: 50 },
  ...[6, 50, 94].flatMap((y) => [6, 50, 94].map((x) => ({ xPct: x, yPct: y }))).filter((p) => !(p.xPct === 50 && p.yPct === 50)),
  { xPct: 28, yPct: 28 }, { xPct: 72, yPct: 28 }, { xPct: 28, yPct: 72 }, { xPct: 72, yPct: 72 },
];

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = src;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error(`Failed to load ${src}`));
    document.body.appendChild(s);
  });
}

async function loadWebgazer() {
  if (window.webgazer) return window.webgazer;
  try {
    await loadScript(LOCAL_SRC);
  } catch {
    await loadScript(CDN_SRC);
  }
  if (!window.webgazer) throw new Error("WebGazer did not initialise");
  return window.webgazer;
}

/**
 * Renders NOTHING in the page flow: only fixed overlays (calibration, validation,
 * result) and a small status chip, so the storefront layout — and every AOI
 * rectangle — is identical to what participants will actually see.
 *
 * Props:
 *  onCalibrationResult(result)  every attempt: { accepted, meanErrorPx, attempt }
 *  onCalibrated(result)         once the participant continues: same + { forced?, demo? }
 *  showPredictionDot            show WebGazer's red dot (keep false in study mode)
 *  quality                      live tracking quality; the chip tells the participant when adaptation is paused
 *  demo                         session-sticky demo flag from the host (the URL query is lost on navigation)
 */
export function EyeTracker({ onCalibrated, onCalibrationResult, showPredictionDot = false, quality = "ok", qualityReasons = [], demo: demoProp = false }) {
  const [phase, setPhase] = useState("loading"); // loading|error|calibrating|validating|result|active
  const [error, setError] = useState(null);
  const [demo, setDemo] = useState(false);
  const [clickCounts, setClickCounts] = useState({});
  // calibration style: "auto" = follow the dot (no clicks, samples recorded while you look), "click" = classic
  const [calMode, setCalMode] = useState("auto");
  const [autoIdx, setAutoIdx] = useState(-1); // -1 = intro screen, 0..8 = current dot
  const autoDotRef = useRef(null);
  const [vIndex, setVIndex] = useState(0);
  const [result, setResult] = useState(null);

  const smootherRef = useRef(null);
  const validationErrs = useRef([]);
  const validationPts = useRef([]); // [{ tx, ty, samples:[{x,y}] }] for the correction fit
  const correctionRef = useRef({ ...IDENTITY });
  const driftRef = useRef(createDriftCorrector(GAZE_CONFIG.drift));
  const stabRef = useRef(createFixationStabilizer(GAZE_CONFIG.fixation));
  const recentRef = useRef([]); // smoothed samples for the click look-back
  const attemptRef = useRef(1);
  const cbRef = useRef({ onCalibrated, onCalibrationResult });
  useEffect(() => {
    cbRef.current = { onCalibrated, onCalibrationResult };
  }, [onCalibrated, onCalibrationResult]);

  // ---- init: WebGazer, or mouse-as-gaze in demo mode -------------------------
  useEffect(() => {
    if (typeof window === "undefined") return;
    let cancelled = false;
    const isDemo = demoProp || new URLSearchParams(window.location.search).get("demo") === "1";
    setDemo(isDemo);
    smootherRef.current = new GazeSmoother({ ...GAZE_CONFIG.kalman, ...GAZE_CONFIG.outlier });

    if (isDemo) {
      const onMove = (e) => {
        gazeBus.emit({ x: e.clientX, y: e.clientY, fx: e.clientX, fy: e.clientY, fixating: false, rawX: e.clientX, rawY: e.clientY, t: performance.now() });
      };
      window.addEventListener("mousemove", onMove);
      setPhase("active");
      cbRef.current.onCalibrated?.({ accepted: true, meanErrorPx: 0, attempt: 0, demo: true });
      return () => window.removeEventListener("mousemove", onMove);
    }

    loadWebgazer()
      .then((webgazer) => {
        if (cancelled) return;
        if (!navigator.mediaDevices?.getUserMedia) {
          setError("This browser does not support camera access.");
          return;
        }
        // Study hygiene: no data carried between participants, and ONE smoothing
        // stage (ours) instead of stacking it on WebGazer's built-in Kalman filter.
        webgazer.saveDataAcrossSessions?.(false);
        webgazer.applyKalmanFilter?.(false);

        webgazer
          .setRegression("ridge")
          .setTracker("TFFacemesh")
          .setGazeListener((data) => {
            if (!data) return;
            const t = performance.now();
            // raw → validation-fitted correction → click drift offset → Kalman → fixation hold
            const c = applyCorrection(correctionRef.current, data.x, data.y);
            const d = driftRef.current.apply(c.x, c.y);
            const s = smootherRef.current.update(d.x, d.y, t);
            const f = stabRef.current.step({ x: s.x, y: s.y, t });
            const recent = recentRef.current;
            recent.push({ x: s.x, y: s.y, t });
            while (recent.length && t - recent[0].t > 1000) recent.shift();
            // rawX/rawY = after calibration correction, before smoothing (the correction itself is logged once)
            // just past an edge = looking AT the edge (WebGazer overshoots there); far past = looking away
            const snap = (v, max) => (v < 0 && v > -EDGE_SNAP_PX ? 0 : v > max - 1 && v < max + EDGE_SNAP_PX ? max - 1 : v);
            const fx = snap(f.x, window.innerWidth), fy = snap(f.y, window.innerHeight);
            gazeBus.emit({ x: s.x, y: s.y, fx, fy, fixating: f.fixating, rawX: d.x, rawY: d.y, t });
          });

        return webgazer.begin().then(() => {
          if (cancelled) return;
          // Stop WebGazer training on every click/mouse move; we train only on calibration dots.
          webgazer.removeMouseEventListeners?.();
          webgazer.setVideoViewerSize?.(200, 150);
          webgazer.showVideoPreview(true).showPredictionPoints(showPredictionDot);
          setPhase("calibrating");
        });
      })
      .catch((err) => {
        if (cancelled) return;
        const msg = String(err?.message || "");
        // WebGazer downloads its face-tracking model from Google on first start; a network failure surfaces as "Failed to fetch"
        if (/fetch|network|load/i.test(msg)) setError("Couldn't download the face-tracking model. Check the internet connection and reload this page.");
        else if (/permission|notallowed|denied/i.test(msg)) setError("Camera access was blocked. Allow the camera for this site in the browser's address bar, then reload.");
        else if (/notfound|device/i.test(msg)) setError("No camera was found. Connect a webcam and reload.");
        else setError(msg || "Could not start the eye tracker.");
      });

    return () => {
      cancelled = true;
      try {
        window.webgazer?.end();
      } catch (e) {
        console.warn("WebGazer teardown:", e);
      }
      WEBGAZER_DOM_IDS.forEach((id) => document.getElementById(id)?.remove());
    };
  }, [showPredictionDot]);

  useEffect(() => {
    if (phase === "active" && !demo) window.webgazer?.showVideoPreview?.(false);
  }, [phase, demo]);

  useEffect(() => {
    if (error) setPhase("error");
  }, [error]);

  // ---- calibration -----------------------------------------------------------
  const startValidation = () => {
    smootherRef.current?.reset();
    stabRef.current.reset();
    correctionRef.current = { ...IDENTITY }; // measure the uncorrected model, then fit
    driftRef.current.reset();
    validationErrs.current = [];
    validationPts.current = [];
    setVIndex(0);
    setPhase("validating");
  };

  const handleCalibrateClick = (pt, e) => {
    const r = e.currentTarget.getBoundingClientRect();
    window.webgazer?.recordScreenPosition?.(r.left + r.width / 2, r.top + r.height / 2, "click");
    const next = { ...clickCounts, [pt.id]: (clickCounts[pt.id] || 0) + 1 };
    setClickCounts(next);
    if (CALIBRATION_POINTS.every((p) => (next[p.id] || 0) >= GAZE_CONFIG.calibration.clicksPerPoint)) startValidation();
  };

  // ---- click-free calibration: each dot shrinks to pull the eye to its centre, then samples are recorded ------
  useEffect(() => {
    if (phase !== "calibrating" || calMode !== "auto" || autoIdx < 0) return;
    if (autoIdx >= CALIBRATION_POINTS.length) return startValidation();
    const A = GAZE_CONFIG.calibration.auto;
    const timers = [];
    for (let k = 0; k < A.samplesPerDot; k++)
      timers.push(setTimeout(() => {
        const r = autoDotRef.current?.getBoundingClientRect();
        if (r) window.webgazer?.recordScreenPosition?.(r.left + r.width / 2, r.top + r.height / 2, "click");
      }, A.settleMs + k * A.sampleEveryMs));
    timers.push(setTimeout(() => setAutoIdx((i) => i + 1), A.settleMs + A.samplesPerDot * A.sampleEveryMs + 80));
    return () => timers.forEach(clearTimeout);
  }, [phase, calMode, autoIdx]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- validation: measure real on-screen error ------------------------------
  useEffect(() => {
    if (phase !== "validating") return;
    if (vIndex >= VALIDATION_POINTS.length) {
      const errs = validationErrs.current.filter(Number.isFinite);
      const rawMean = errs.length ? errs.reduce((a, b) => a + b, 0) / errs.length : Infinity;
      // pick identity / affine / polynomial by leave-one-out error on the 13 dots (honest: each dot is
      // scored by a model fitted WITHOUT it), so the reported error is not an in-sample flattery
      const pts = validationPts.current.filter((p) => p.samples.length);
      const mean = (arr) => arr.reduce((a, b) => a + b, 0) / arr.length;
      const chosen = chooseCorrection(
        pts.map((p) => ({ tx: p.tx, ty: p.ty, px: mean(p.samples.map((q) => q.x)), py: mean(p.samples.map((q) => q.y)) })),
        { W: window.innerWidth, H: window.innerHeight, ...GAZE_CONFIG.correction }
      );
      const loo = chosen.looErrorPx[chosen.kind];
      const useCorrection = chosen.kind !== "identity" && loo != null && loo < rawMean;
      const finalErr = useCorrection ? loo : rawMean;
      const correction = chosen.model;
      correctionRef.current = useCorrection ? correction : { ...IDENTITY };
      smootherRef.current?.reset();
      stabRef.current.reset();
      const r = {
        accepted: finalErr <= GAZE_CONFIG.calibration.maxMeanErrorPx,
        meanErrorPx: Number.isFinite(finalErr) ? Math.round(finalErr) : null,
        rawErrorPx: Number.isFinite(rawMean) ? Math.round(rawMean) : null, // before correction
        correction: useCorrection ? chosen.kind : null, // 'affine' | 'poly'
        correctionModel: useCorrection ? JSON.parse(JSON.stringify(correction, (k, v) => (typeof v === "number" ? +v.toFixed(5) : v))) : null,
        looErrorPx: chosen.looErrorPx,
        samplesPerDot: validationPts.current.map((p) => p.samples.length), // 0s = no gaze arrived (camera/face/model problem)
        noGaze: validationPts.current.every((p) => p.samples.length === 0),
        attempt: attemptRef.current,
      };
      setResult(r);
      setPhase("result");
      cbRef.current.onCalibrationResult?.(r);
      return;
    }
    const p = VALIDATION_POINTS[vIndex];
    const cx = (p.xPct / 100) * window.innerWidth;
    const cy = (p.yPct / 100) * window.innerHeight;
    const startT = performance.now();
    const dists = [];
    const samples = [];
    const off = gazeBus.subscribe((s) => {
      if (s.t - startT < GAZE_CONFIG.calibration.validationSettleMs) return;
      dists.push(Math.hypot(s.x - cx, s.y - cy));
      samples.push({ x: s.x, y: s.y });
    });
    const to = setTimeout(() => {
      off();
      validationPts.current.push({ tx: cx, ty: cy, samples });
      validationErrs.current.push(dists.length ? dists.reduce((a, b) => a + b, 0) / dists.length : NaN);
      setVIndex((i) => i + 1);
    }, GAZE_CONFIG.calibration.validationMs);
    return () => {
      off();
      clearTimeout(to);
    };
  }, [phase, vIndex]);

  // ---- implicit drift correction: clicks on interactive elements are where the eye is -----------------
  useEffect(() => {
    const cfg = GAZE_CONFIG.drift;
    if (phase !== "active" || demo || !cfg.enabled) return;
    const onDown = (e) => {
      if (!e.isPrimary || !(e.target instanceof Element) || !e.target.closest(cfg.selector)) return;
      const now = performance.now();
      const win = recentRef.current.filter((q) => now - q.t <= cfg.lookbackMs);
      if (!win.length) return;
      const gaze = { x: win.reduce((a, q) => a + q.x, 0) / win.length, y: win.reduce((a, q) => a + q.y, 0) / win.length };
      if (driftRef.current.noteClick({ x: e.clientX, y: e.clientY }, gaze)) track("session", { action: "drift_update", ...driftRef.current.offset() });
    };
    window.addEventListener("pointerdown", onDown, { capture: true, passive: true });
    return () => window.removeEventListener("pointerdown", onDown, { capture: true });
  }, [phase, demo]);

  const recalibrate = () => {
    window.webgazer?.clearData?.();
    correctionRef.current = { ...IDENTITY };
    driftRef.current.reset();
    attemptRef.current += 1;
    smootherRef.current?.reset();
    setClickCounts({});
    setAutoIdx(-1);
    setResult(null);
    setPhase("calibrating");
  };

  const proceed = () => {
    setPhase("active");
    cbRef.current.onCalibrated?.({ ...result, forced: !result?.accepted });
  };

  // ---- render (fixed overlays only) ------------------------------------------
  const overlay = "fixed inset-0 z-[100] flex flex-col items-center justify-center bg-ink text-surface";

  if (phase === "loading")
    return (
      <div data-gaze-ignore className={overlay}>
        <p className="animate-pulse text-sm text-surface/60">Starting camera…</p>
      </div>
    );

  if (phase === "error")
    return (
      <div data-gaze-ignore className={overlay}>
        <p className="max-w-sm text-center text-sm font-semibold text-destructive">{error}</p>
        <p className="mt-2 max-w-sm text-center text-xs text-surface/50">
          Check that camera access is allowed, or ask the researcher for help. (Researchers: add ?demo=1 to test without a camera.)
        </p>
      </div>
    );

  if (phase === "calibrating" && calMode === "auto") {
    const pt = CALIBRATION_POINTS[Math.min(Math.max(autoIdx, 0), CALIBRATION_POINTS.length - 1)];
    const A = GAZE_CONFIG.calibration.auto;
    return (
      <div data-gaze-ignore className={overlay}>
        {autoIdx < 0 ? (
          <div aria-live="polite" className="glass-dark max-w-md rounded-3xl p-6 text-center">
            <h2 className="text-xl font-semibold">Follow the dot{attemptRef.current > 1 ? ` (attempt ${attemptRef.current})` : ""}</h2>
            <p className="mt-2 text-sm text-surface/60">A dot will appear in 9 places. Just look at its centre until it moves on — no clicking. Keep your head still. About {Math.round((CALIBRATION_POINTS.length * (A.settleMs + A.samplesPerDot * A.sampleEveryMs)) / 1000)} seconds.</p>
            <div className="mt-5 flex flex-col items-center gap-2">
              <button autoFocus onClick={() => setAutoIdx(0)} className="pill bg-surface px-6 py-3 text-sm font-semibold text-ink">Start</button>
              <button onClick={() => setCalMode("click")} className="text-xs text-surface/50 underline-offset-2 hover:text-surface hover:underline">Prefer clicking each dot instead?</button>
            </div>
          </div>
        ) : (
          <>
            <p className="absolute top-8 text-sm text-surface/60" aria-live="polite">Look at the dot ({Math.min(autoIdx + 1, CALIBRATION_POINTS.length)}/{CALIBRATION_POINTS.length})</p>
            <div ref={autoDotRef} key={autoIdx} className="absolute grid h-10 w-10 place-items-center" style={pt.style}>
              <span className="zia-cal-ring absolute inset-0 rounded-full border-2 border-surface/80" style={{ animationDuration: `${A.settleMs}ms` }} />
              <span className="h-2.5 w-2.5 rounded-full bg-destructive" />
            </div>
          </>
        )}
        <CameraCheck />
      </div>
    );
  }

  if (phase === "calibrating")
    return (
      <div data-gaze-ignore className={overlay}>
        <div aria-live="polite" className="glass-dark max-w-md rounded-3xl p-6 text-center">
          <h2 className="text-xl font-semibold">Calibrate your gaze{attemptRef.current > 1 ? ` (attempt ${attemptRef.current})` : ""}</h2>
          <p className="mt-2 text-sm text-surface/60">
            Click each dot {GAZE_CONFIG.calibration.clicksPerPoint} times while looking at it. Keep your head still.
          </p>
        </div>
        {CALIBRATION_POINTS.map((pt) => {
          const count = clickCounts[pt.id] || 0;
          const max = GAZE_CONFIG.calibration.clicksPerPoint;
          const done = count >= max;
          return (
            <button
              key={pt.id}
              onClick={(e) => handleCalibrateClick(pt, e)}
              disabled={done}
              style={{ ...pt.style, background: done ? "var(--success)" : `color-mix(in oklab, var(--destructive) ${100 - Math.round((count / max) * 90)}%, var(--surface))` }}
              aria-label={`Calibration point ${pt.id}, ${count} of ${max}`}
              className="absolute grid h-8 w-8 place-items-center rounded-full text-[10px] font-bold text-surface transition hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-surface"
            >
              {done ? "✓" : ""}
            </button>
          );
        })}
        <CameraCheck />
      </div>
    );

  if (phase === "validating") {
    const p = VALIDATION_POINTS[Math.min(vIndex, VALIDATION_POINTS.length - 1)];
    return (
      <div data-gaze-ignore className={overlay}>
        <p className="absolute top-10 text-sm text-surface/60">
          Checking accuracy — just look at the dot ({Math.min(vIndex + 1, VALIDATION_POINTS.length)}/{VALIDATION_POINTS.length}). Don’t click.
        </p>
        <div
          className="absolute h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full bg-destructive ring-4 ring-surface/30"
          style={{ left: `${p.xPct}%`, top: `${p.yPct}%` }}
        />
        <CameraCheck />
      </div>
    );
  }

  if (phase === "result") {
    const canForce = attemptRef.current >= GAZE_CONFIG.calibration.forceContinueAfterAttempts;
    return (
      <div data-gaze-ignore className={overlay}>
        <div className="glass-dark max-w-sm rounded-3xl p-8 text-center">
          <h2 className="mb-2 text-xl font-bold">{result?.accepted ? "Calibration complete" : result?.noGaze ? "No gaze detected" : "Accuracy too low"}</h2>
          <p className="mb-6 text-sm text-surface/60">
            {result?.accepted
              ? `Average error about ${result.meanErrorPx}px${result.correction && result.rawErrorPx != null ? ` (${result.rawErrorPx}px before automatic correction)` : ""}. You’re ready to continue.`
              : result?.noGaze
                ? "We couldn't see your eyes during the check, so no gaze was measured. Make sure the preview shows “Face found”, face the light, then recalibrate. If the preview stays black, the browser is using the wrong camera or a blocker stopped the face model from loading."
                : `Average error ${result?.meanErrorPx ?? "unknown"}px. Try better lighting, sit closer, keep your head still, and recalibrate.`}
          </p>
          <div className="flex justify-center gap-3">
            {result?.accepted ? (
              <button onClick={proceed} className="pill bg-surface px-6 py-3 text-sm font-semibold text-ink">Continue</button>
            ) : (
              <>
                <button onClick={recalibrate} className="pill bg-surface px-6 py-3 text-sm font-semibold text-ink">Recalibrate</button>
                {canForce && (
                  <button onClick={proceed} className="pill border border-surface/30 px-6 py-3 text-sm font-semibold text-surface">Continue anyway</button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  // active: tiny status chip (only the bubble toggle inside it is clickable)
  return (
    <div
      data-gaze-ignore
      className="pointer-events-none fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-full bg-ink/85 px-3 py-1 font-mono text-[11px] text-surface"
    >
      <span role="status" aria-live="polite">
      {demo
        ? "DEMO · mouse as gaze"
        : quality === "lost"
          ? "Gaze paused · face not found"
          : quality === "poor" && qualityReasons.includes("head_moved")
            ? "Gaze paused · move back to where you calibrated"
            : quality === "poor"
            ? "Gaze paused · low tracking quality"
            : `Gaze on · ±${result?.meanErrorPx ?? "?"}px`}
      </span>
      <BubbleToggle />
    </div>
  );
}

/**
 * Live camera + face status during calibration, so "no gaze" is diagnosable on the spot (wrong camera, face not
 * found, face model blocked). Sits in a gap between calibration dots (10/50/90 %) and validation dots (6/28/50/72/94 %).
 */
function CameraCheck() {
  const canvasRef = useRef(null);
  const [status, setStatus] = useState({ camera: false, face: false, gaze: false });
  useEffect(() => {
    let lastGaze = 0;
    const off = gazeBus.subscribe(() => (lastGaze = performance.now()));
    const timer = setInterval(() => {
      const v = document.getElementById("webgazerVideoFeed");
      const camera = !!v && v.readyState >= 2 && v.videoWidth > 0;
      let face = false;
      try {
        const mesh = window.webgazer?.getTracker?.()?.getPositions?.();
        face = Array.isArray(mesh) && mesh.length > 0;
      } catch { /* tracker not ready */ }
      const c = canvasRef.current;
      const g = c?.getContext("2d");
      if (camera && g) {
        g.save();
        g.translate(c.width, 0);
        g.scale(-1, 1); // mirror, like a selfie view
        g.drawImage(v, 0, 0, c.width, c.height);
        g.restore();
      }
      setStatus({ camera, face, gaze: performance.now() - lastGaze < 1000 });
    }, 150);
    return () => { off(); clearInterval(timer); };
  }, []);
  // Portrait phones: the landscape gap (39 %, 83 %) lands on the bottom-centre dot, so use the gap between the
  // 28 % and 50 % rows instead (clear of every calibration and validation dot at phone sizes).
  const [portrait, setPortrait] = useState(() => typeof window !== "undefined" && window.innerHeight > window.innerWidth);
  useEffect(() => {
    const on = () => setPortrait(window.innerHeight > window.innerWidth);
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  const ok = status.camera && status.face;
  const label = !status.camera ? "No camera image" : !status.face ? "Face not found — face the light, centre yourself" : status.gaze ? "Face found · gaze OK" : "Face found";
  return (
    <div className="pointer-events-none absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1.5" style={portrait ? { left: "50%", top: "39%" } : { left: "39%", top: "83%" }} aria-live="polite">
      <canvas ref={canvasRef} width={144} height={108} className={`rounded-xl bg-black ring-2 ${ok ? "ring-success" : "ring-destructive"}`} />
      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${ok ? "bg-success/20 text-success" : "bg-destructive/20 text-destructive"}`}>{label}</span>
    </div>
  );
}
