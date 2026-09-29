# ZIA core logic — map, contracts, tuning

## Pipeline (each stage after AOI is a pure function; `replay()` runs it with no webcam/DOM)

```
WebGazer → Kalman (lib/kalman) → gazeBus → resolveAOI (lib/aoi)
   → engine.onSample:
        scanpath (visits, transitions, revisits, familiarity)      lib/scanpath
        dwell (350ms Midas-touch guard only)                       lib/dwell
        strategy: serial | foraging | recall | unknown             lib/strategy   (Bailly 2014 + Todi 2021)
        intent: focus | struggle | abandon | neutral | unknown     lib/intent
        stage: browsing … committing (from UI events)              lib/stage
        cost: predicted Δ seconds per strategy, min over plausible lib/costModel  (Quade 2010 + Todi 2021)
        gate: fixation · strategy · Δ · safety → reveal | none     lib/gate
   → adaptiveStore (per-card external store) → useAdaptiveState → useCardMorph (GSAP)
   → every stage emits events → telemetry.track → eventQueue → localStorage → corpus export
```

## Files
| File | Role |
|---|---|
| lib/config.js | ALL thresholds. `PILOT` = hypothesis to fit on your recordings |
| lib/contracts.js, telemetry.js | event schema, context stamping (studyMode, demo, catalogVersion) |
| lib/eventQueue.js, runtime.js | batched persistence, quota-safe, per-participant delete |
| lib/kalman.js, gazeBus.js, aoi.js, dwell.js | signal + AOI + fixation |
| lib/layout.js | reading-order layout (needed by the search models) |
| lib/scanpath.js, strategy.js, intent.js, stage.js | interpretation |
| lib/costModel.js, gate.js | simulate-before-morph + explicit gating |
| lib/engine.js | orchestrator (no DOM) |
| lib/adaptiveStore.js, hooks/useAdaptiveState.js | state seam for cards |
| hooks/useZiaEngine.js | browser adapter (layout, pointer, gaze) |
| hooks/useCardMorph.js | GSAP timeline, interruptible |
| lib/studyMode.js | counterbalanced arm assignment |
| lib/corpus.js, replay.js | export, summaries, labelled gate rows, deterministic replay |

## Card contract (Lovable markup ⇄ logic)
`data-aoi-type="product-card"` + `data-aoi-id={id}` (+ optional `data-aoi-group`, `data-aoi-part`);
overlay panel `data-aoi-type="product-details"` `data-aoi-id={id+"-details"}` positioned absolutely;
`data-morph="media|image|panel|row"`; call `useAdaptiveState(id)`, `useCardMorph(ref,id,open)`, `trackUI("details_dismiss",{cardId})`.
Static arm: same DOM, same manual "Details" button, same animation; the engine simply never opens cards.

## Design decisions to confirm with supervisors
1. Slide "Focus → Leave alone" vs "auto-reveal on sustained intent": implemented as a NON-intrusive overlay allowed in Focus/Struggle;
   layout re-arrangement and the Abandon "intervene" action are not implemented (seam: intent events).
2. Bailly "directed search" is mapped to Todi "recall"; foraging needs real groups (category) — a flat grid reports ~0.
3. Strategy is held for `strategy.holdMs` after scanning stops (a stare is not a new strategy).
4. Static arm logs `wouldReveal` counterfactuals (shadow mode) — disclose in consent/analysis.

## Tuning loop
1. Record: `createRecorder` (lib/replay.js) or export a session's gaze + hit + ui events.
2. `replay(recording, {config})` → events → `summarize()` (false-trigger rate, gate reasons).
3. Change ONLY lib/config.js; the target is a low false-trigger rate, not many reveals.
