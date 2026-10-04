# Logic seams

The finished pipeline lives in `src/zia/` (see `src/zia/README.md`). Search for `LOGIC-SEAM:` for the remaining host-side plug points. Status: STUB | PARTIAL | WIRED.

| Seam | File | Stage | Signature | Current behaviour | Called by → calls | Status |
| --- | --- | --- | --- | --- | --- | --- |
| Calibration start gate | src/lib/study.ts | WebGazer | `requestCalibrationStart(): void` | Dispatches `nexus:calibration-start` only from the visible Start calibration control | calibrate route → ZiaHost | WIRED |
| ZiaHost → ZiaRuntime | src/components/seams/ZiaHost.tsx | WebGazer | `<ZiaRuntime enabled mode demo participantId catalogVersion onCalibrated />` | First mount requires consent, pathname `/calibrate`, and the explicit start event; after completion the same mounted runtime may continue on shop/product/search/category/cart/checkout/task. Completion time is stored, but never auto-starts a new camera session. | __root → EyeTracker, useZiaEngine, GazeDebugBar | WIRED |
| GazeProvider / useGazeRef | src/components/seams/GazeProvider.tsx | WebGazer | `useGazeRef(): MutableRefObject<{x,y,rawX?,rawY?,t} \| null>` | Mirrors gazeBus into a ref (no React state); Demo badge + demo telemetry flag | root → gazeBus.subscribe | WIRED |
| Kalman | src/zia/lib/kalman.js | Kalman | `GazeSmoother` | Real | EyeTracker → gazeBus | WIRED |
| AOI | src/zia/lib/aoi.js | AOI engine | `resolveAOI(x,y,opts)` | Real | useZiaEngine | WIRED |
| Dwell | src/zia/lib/dwell.js | Dwell classifier | `createDwellTracker({thresholdMs,graceMs})` | Real (350 ms) | engine | WIRED |
| Strategy / intent / stage | src/zia/lib/{scanpath,strategy,intent,stage}.js | Intent states | see files | Real | engine | WIRED |
| Gate + cost model | src/zia/lib/{gate,costModel}.js | Decision gate | `createGate(cfg, stageCfg)`, `predictDelta(...)` | Real | engine → adaptiveStore | WIRED |
| useAdaptiveState | src/hooks/useAdaptiveState.ts (shim) → src/zia/hooks/useAdaptiveState.js | Intent states | `(aoiId: string) => "default" \| "expanded"` | Real; static arm never expands | ProductCard | WIRED |
| useCardMorph | src/zia/hooks/useCardMorph.js | GSAP morphing | `(ref, cardId, open: boolean) => void` | Real GSAP timeline, reduced-motion aware | ProductCard | WIRED |
| ProductCard | src/components/commerce/ProductCard.tsx | Decision gate (consumer) | reads useAdaptiveState + manual Details | Same DOM in both arms | shop, category, search, related, wishlist | WIRED |
| track | src/lib/telemetry.ts | Event queue | `(e: TelemetryEvent) => void` | Stamps + forwards to src/zia eventQueue | SearchBox, zia | WIRED |
| trackUI | src/zia/lib/uiEvents.js | Event queue | `(action, payload) => event` | Logs + informs stage tracker | store, filters, cart, checkout, product, task, card | WIRED |
| Study mode | src/components/seams/StudyMode.tsx → src/zia/lib/studyMode.js | Decision gate (input) | `assignStudyMode(participantNumber, {urlMode?, allowOverride?})` | Counterbalanced; first wins; override only researchers on setup | participant | WIRED |
| Signal quality | src/zia/lib/quality.js, src/zia/hooks/useSignalQuality.js | WebGazer (health) | `createQualityMonitor(cfg)`, `useSignalQuality({enabled, demo}) → 'ok'\|'poor'\|'lost'` | Real; luminance from the hidden WebGazer video; logs `quality` events | ZiaRuntime → useZiaEngine quality, EyeTracker chip | WIRED |
| Transparency cue | src/zia/hooks/useAdaptiveState.js (`useAdaptiveReason`) | Decision gate (consumer) | `(aoiId) => {source,intent,strategy,fixationMs,cumulativeMs} \| null` | "Shown because you looked here" + struggle assist inside the overlay panel | ProductCard | WIRED |
| Compare assist | src/zia/lib/engine.js (+ assistStore.js, hooks/useAssist.js) | Intent states → assist | `assistStore.set({kind:'compare', ids})` on entering struggle | Adaptive: "Torn between them?" prompt (CompareTray); static: `assist` event with applied=false | engine → CompareTray | WIRED |
| Checkout hesitation | src/zia/lib/hesitation.js, hooks/useAssist.js (`useHesitationAssist`) | Intent states → assist | dwell on `cart-summary`/`checkout-cta` ≥ 2.5 s without acting, or 20 s idle | Adaptive: reassurance panel under the cart buttons; static: counterfactual event | cart route | WIRED |
| Gaze bubble | src/zia/components/gaze/GazeBubble.jsx | WebGazer (feedback) | `<GazeBubble errorPx quality />`, `?bubble=0` hides | Outlined transparent circle sized from calibration error | ZiaRuntime | WIRED |
| A/B analysis | src/zia/lib/analysis.js | Analytics | `analyzeStudy(events, {tasks})`, `participantsToCSV`, `comparisonsToCSV`, `gateRowsToCSV` | Real, pure; task criteria from `studyTaskCriteria` (src/lib/study.ts) | admin | WIRED |
| Export / delete | src/zia/lib/runtime.js, corpus.js | Event queue | `exportCorpus(opts)`, `deleteMyData()`, `toNDJSON`, `summarize` | Real, browser-only | debrief, admin | WIRED |

Removed (superseded by src/zia): `src/core/*`, `src/hooks/useGazeTracker.ts`, `src/components/site/CalibrationGrid.tsx`, `src/lib/calibration.ts`, calibrate `onPointCaptured`.

## Seams changed (zero-input decision support)

- Calibration is click-free by default ("follow the dot": 9 dots, samples recorded while looking, ≈ 12.5 s); the click
  grid stays as an option. Config: `GAZE_CONFIG.calibration.auto`.
- `lib/comparison.js`: A↔B↔A gaze alternation among ≤ 3 cards (≥ 3 switches in 8 s) triggers the compare assist with
  reason `comparison`, typically within ~4 s — before the broader `struggle` state. Shared cooldown with struggle.
- Host: `src/lib/searchContext.ts` (submitted query → criteria; "fits your search" checks), `src/lib/interest.ts`
  (gaze-dwell interest profile on this device → suggestions), `GazeComparePopover` (anchored next to the compared cards,
  ringed via `data-gaze-compared`), `ResumeCard` (Abandon → Intervene on tab return / gaze return; `assist` kind `resume`).
- `GazeMicroAssists` (src/components/commerce): price hesitation (1.2 s near a card price → price-vs-category, shipping, returns),
  reading assist (3 s cumulative in an open details panel → `data-reading`), filter struggle (2.5 s across ≥2 filter groups in
  10 s with no filter change → one-tap filter from `filterSuggest`). `assist` kinds `price_hint` / `reading` / `filter`, reason `gaze_dwell`.
- Between-page ordering: `orderByInterest` (src/lib/interest.ts) sorts shop/category grids by looked-at subcategory on page entry
  (never while on the page); `assist` kind `reorder`, reason `page_entry`; "default order" opt-out.
- Cart inspector (src/components/commerce/inspect): 1.5 s gaze on a cart line (progress ring from 0.35 s; buttons excluded)
  morphs it open: framer-motion shared layout (thumbnail → 3D stage), three.js procedural model per product type in its
  colorway (drag/zoom/turn), full specs + catalog context (GSAP stagger), 6-month price line (recharts, GSAP draw). Price
  history is SIMULATED, seeded per product (`priceHistory.ts`), labelled as sample data. Closed items are not reopened by
  gaze for 30 s. `assist` kind `inspect`; ui `inspect_open` / `inspect_close` (reason gaze | manual | user_dismiss | escape).
- Card targeting (`lib/cardSnap.js`, wired in `useZiaEngine`): gaze in a gutter or ≤ 48 px off a card edge counts as
  that card; the current card is sticky within 36 px; switching needs ≥ 24 px depth into the next card or 150 ms on it.
  The resolved card gets a quiet outline (`data-gaze-focus`). Comparison: 2–4 cards, each looked at twice
  (switches ≥ 2k − 1); evidence.pattern = back_and_forth | sequence | revisits. Compare list holds up to 4.
- `WhyChangedPanel` + `adaptationLog`: every applied adaptation in plain words (repeats within 10 min collapse).
- `decisions.ts`: comparison memory → cart "Chosen over X: $50 cheaper · …". Debrief: `attentionSummary` (src/zia/lib/analysis.js).
- Gaze-driven UI (popover, suggestions, resume, micro-assists, reorder) is adaptive-arm only; the static arm logs `assist` with applied=false.

## Seams changed (edge accuracy)

- Validation is now 13 dots (3×3 at 6/50/94 % + 4 at 28/72 %): 5 levels per axis, needed because symmetric edge compression
  looks linear through 3 levels. `chooseCorrection` picks identity / affine / cubic-polynomial (Cerrolaza et al. 2008/2012) by
  leave-one-out error, and the participant-facing accuracy is that LOO error (not in-sample).
- Click drift is a local Gaussian-RBF field (σ 260 px): corrections stay where the clicks were.
- Bubble smoothing: 1€ filter (Casiez et al. 2012). Gaze within 80 px past an edge snaps to the edge for AOI + bubble.
- Quality: `head_moved` when the face (WebGazer face mesh) moves > 30 % of its size or ±15 % in scale from the calibration pose.
- Simulated WebGazer-like data with edge compression: right-edge error 133 → 26 px, overall 86 → 25 px.

## Seams changed (gaze accuracy)

- `lib/gazeCorrection.js`: the 5-dot validation now fits x' = a·x + b per axis (slopes outside 0.6–1.8 → offset only) and keeps it
  only if it lowers the error; calibration events carry `rawErrorPx` and `correction`. Clicks on interactive elements nudge a drift
  offset (`session` events `drift_update`). A fixation stabiliser feeds AOI resolution and the bubble (`fx, fy` on gazeBus).
- Kalman retuned (q 2e4→6e3, r 2500→3600). Simulated WebGazer-like data: mean error 109→37 px, jitter 15.6→4.5 px/sample.
- The superseded prototypes `useDwellClassifier` / `useSemanticAOIEngine` (setTimeout dwell, React-state AOI) stay retired.

## Seams changed (decision support)

- Gate stare path (`gate.stareMs` 1500): one long continuous look passes the strategy check even when no strategy is known yet;
  the cost model still decides (≈2 s in practice). Glances never reveal. `closeGraceMs` 700 → 1500; GSAP morph slowed (0.85 s).
- New `assist` event and UI actions `compare_add`, `compare_open`, `assist_accept`, `assist_dismiss` (additive).
- Catalog-only decision stats (src/lib/insights.ts): rating rank, price vs category average, value score, closest alternatives.

## Seams changed (core completion)

- `engine.tick` only treats the stream as "no target" once samples are stale (≥ `staleSampleMs`). Before, the 100 ms heartbeat reset the
  scanpath's 120 ms switch grace between live samples, so card transitions never registered in the browser (replays without ticks hid it).
- `?demo=1` is sticky for the browser session (`useDemoFlag`), so in-app navigation can no longer flip a demo run to real data.
- `sus_submit` and the task events reach the corpus even after a reload (`ensureZiaStore` keeps the arm/demo context).
- New event type `quality`; new UI action `sus_submit` (both additive in contracts.js and telemetry.types.ts).

## Seams changed (earlier)

- Added `// LOGIC-SEAM: WebGazer` at `src/lib/study.ts` for the explicit start event.
- Added `// LOGIC-SEAM: WebGazer` at `src/components/seams/ZiaHost.tsx` for the route, consent, and user-gesture gate.
- No existing `LOGIC-SEAM` comment was deleted or renamed.

## Current UI and events

- Adaptive state is still read only through `useAdaptiveState`; no UI writes adaptive state directly.
- No new telemetry event is emitted through `track()` by this change.
- `src/zia/` is unchanged.

## Roles (researcher and participant)
- Both roles take the same study flow (consent → participant setup → calibration → tasks) and get every feature of
  their arm. AccountBar shows "My study" / "Try the study" for both; researchers also get the Dashboard (server-checked).
- Setup is one step, "Generate participant number": the next number on this machine, with its counterbalanced arm
  assigned silently (participants are not shown it). The arm is saved with the number in `nexus.study.v1`, so closing
  the browser no longer drops it. Researchers can type a number, pick the arm and run without a camera.
- Reset: dashboard "Reset participants on this machine" (numbering back to P-001, current participant/arm cleared,
  recordings optionally deleted); `supabase/reset-participants.sql` resets account roles and calibration dates.
- Researchers can pick the arm and run without a camera on the setup page. `RoleStamp` puts `role` on every event;
  the dashboard leaves researcher sessions out of the arm comparison unless "Include researcher test sessions" is ticked.
- Accessibility settings (`lib/a11yPrefs.ts`, applied by `A11yPrefs`) work on every page for both roles. "Turn off
  adaptive UI" makes the session behave as static and logs `adaptive_opt_out`; analysis sets that participant aside.
- Consent is versioned (`CONSENT_VERSION` in lib/study.ts). An older agreement must be renewed before the camera starts.

## Researcher dashboard (/admin)
Computed in the browser from this machine's recordings plus imported NDJSON exports (`analyzeStudy`): stat tiles per
arm (participants, median total time, success, SUS, calibration error), per-task time and success charts, adaptation
activity (applied in adaptive vs counterfactual in static), sortable participant table, statistical tests, exports,
and lab-machine reset. The server only reports how many accounts signed up (profiles.study_group is not the arm).

## Central recordings (study_uploads)
- `src/lib/studySync.ts`, started by `RoleStamp`: every 15 s (and on tab hide) uploads new events of this account's
  consented sessions to `public.study_uploads` (batches ≤ 500, per-session cursor; duplicates are dropped on read).
  Only sessions recorded under consent v3 are uploaded; earlier recordings stay local (use "Add exports").
- RLS (`supabase/study-uploads.sql`): insert/delete own rows; only researchers can read. The dashboard's
  "All machines" source reads everything; "Delete my data" removes the participant's uploaded rows too.
