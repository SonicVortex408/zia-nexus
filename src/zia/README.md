# ZIA core logic — map, contracts, tuning

## Pipeline (each stage after AOI is a pure function; `replay()` runs it with no webcam/DOM)

```
WebGazer → validation-fitted correction + click drift (lib/gazeCorrection) → Kalman (lib/kalman)
   → fixation stabiliser (lib/gazeCorrection) → gazeBus {x,y (Kalman), fx,fy (stabilised), rawX,rawY (corrected, unsmoothed)}
   → resolveAOI(fx, fy) (lib/aoi)
   → engine.onSample:
        scanpath (visits, transitions, revisits, familiarity)      lib/scanpath
        dwell (350ms Midas-touch guard only)                       lib/dwell
        strategy: serial | foraging | recall | unknown             lib/strategy   (Bailly 2014 + Todi 2021)
        intent: focus | struggle | abandon | neutral | unknown     lib/intent
        stage: browsing … committing (from UI events)              lib/stage
        cost: predicted Δ seconds per strategy, min over plausible lib/costModel  (Quade 2010 + Todi 2021)
        gate: fixation · strategy · Δ · safety → reveal | none     lib/gate
   → adaptiveStore (per-card external store) → useAdaptiveState → useCardMorph (GSAP)
   → every stage emits events → telemetry.track → eventQueue → localStorage → corpus export → analysis (A/B report)
quality monitor (lib/quality): sample rate · jitter · off-screen · frame luminance → ok | poor | lost → engine.setQuality
```

## Files
| File | Role |
|---|---|
| lib/config.js | ALL thresholds. `PILOT` = hypothesis to fit on your recordings |
| lib/contracts.js, telemetry.js | event schema, context stamping (studyMode, demo, catalogVersion) |
| lib/eventQueue.js, runtime.js | batched persistence, quota-safe, per-participant delete |
| lib/kalman.js, gazeBus.js, aoi.js, dwell.js | signal + AOI + fixation |
| lib/gazeCorrection.js | 13-dot correction (identity / affine / cubic polynomial by leave-one-out), local RBF click-drift field, fixation stabiliser, 1€ filter |
| lib/layout.js | reading-order layout (needed by the search models) |
| lib/scanpath.js, strategy.js, intent.js, stage.js | interpretation |
| lib/costModel.js, gate.js | simulate-before-morph + explicit gating |
| lib/comparison.js | comparison detector for 2–4 cards (A↔B↔A, or the same sequence A→B→C→A→B→C; one-off glances cost their switches) → compare assist, grows A,B → A,B,C while shown |
| lib/cardSnap.js | card-level targeting: expanded AOIs (gutter / just off-screen → nearest card) + sticky hysteresis; `data-gaze-focus` outline |
| lib/engine.js | orchestrator (no DOM) |
| lib/adaptiveStore.js, hooks/useAdaptiveState.js | state seam for cards |
| hooks/useZiaEngine.js | browser adapter (layout, pointer, gaze) |
| hooks/useCardMorph.js | GSAP timeline, interruptible |
| lib/studyMode.js | counterbalanced arm assignment |
| lib/corpus.js, replay.js | export, summaries, labelled gate rows, deterministic replay |
| lib/quality.js, hooks/useSignalQuality.js | live tracking quality (face lost, low light, jitter, off-screen) with hysteresis; pauses adaptation |
| lib/analysis.js | A/B comparison: per-participant task time / success / errors / SUS, Welch t, Mann–Whitney U, Cohen's d, Fisher exact, CSV; `attentionSummary` (per-product gaze time for the debrief) |
| components/gaze/GazeTrailOverlay.jsx | `?debug=1` visual debugger: raw vs smoothed trail, AOI outline, numbered scanpath, intent/strategy/quality strip |

## Card contract (Lovable markup ⇄ logic)
`data-aoi-type="product-card"` + `data-aoi-id={id}` (+ optional `data-aoi-group`, `data-aoi-part`);
overlay panel `data-aoi-type="product-details"` `data-aoi-id={id+"-details"}` positioned absolutely;
`data-morph="media|image|panel|row"`; call `useAdaptiveState(id)`, `useCardMorph(ref,id,open)`, `trackUI("details_dismiss",{cardId})`.
Transparency: `useAdaptiveReason(id)` returns `{source:'gaze', intent, strategy, fixationMs, cumulativeMs}` while the ENGINE has the card open
(null for manual opens) — the card shows "Shown because you looked here"; a struggle reveal adds `data-assist="1"` (larger text, 44px close target).
Static arm: same DOM, same manual "Details" button, same animation; the engine simply never opens cards.

## Design decisions to confirm with supervisors
1. Slide "Focus → Leave alone" vs "auto-reveal on sustained intent": implemented as a NON-intrusive overlay allowed in Focus/Struggle,
   plus a stare path (one ≈2 s continuous look). Struggle additionally offers a compare suggestion; checkout hesitation shows a
   reassurance panel built only from catalog/policy facts (no countdowns or invented scarcity). Layout re-arrangement is not implemented.
5. The participant-visible gaze bubble (GazeBubble) can change where people look: keep it identical in both arms or disable it
   with `?bubble=0` for formal sessions.
2. Bailly "directed search" is mapped to Todi "recall"; foraging needs real groups (category) — a flat grid reports ~0.
3. Strategy is held for `strategy.holdMs` after scanning stops (a stare is not a new strategy).
4. Static arm logs `wouldReveal` counterfactuals (shadow mode) — disclose in consent/analysis.

## Failure modes (tracking quality)
| Condition | Detected by | Effect |
|---|---|---|
| Face out of view / camera stalled | sample rate < `quality.lostHz` | `lost`: intent `unknown`, no reveals, chip "Gaze paused · face not found" |
| Low light (≈50 lux) | frame luminance < `quality.minLuma` | `poor`: adaptation paused, logged with reason `low_light` |
| Noisy predictions | median |raw − smoothed| > `quality.maxJitterPx` | `poor` (`jitter`) |
| Looking away from screen | > `quality.maxOffscreen` raw samples off-screen | `poor` (`offscreen`) |
| Inaccurate calibration (forced continue) | validation error | `poor` for the whole session |
| Head moved since calibration | face-mesh box shift > 30 % / scale ±15 % | `poor` (`head_moved`), chip "move back to where you calibrated" |
Every change is a `quality` event; `analysis.participantRows` counts drops per participant. Lost tracking is never read as abandonment.

## Tuning loop
1. Record: `createRecorder` (lib/replay.js) or export a session's gaze + hit + ui events.
2. `replay(recording, {config})` → events → `summarize()` (false-trigger rate, gate reasons).
3. Change ONLY lib/config.js; the target is a low false-trigger rate, not many reveals.
