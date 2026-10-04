# Telemetry contract

Sources of truth: `src/lib/telemetry.types.ts` (TS + zod) and `src/zia/lib/contracts.js` (runtime schema, `SCHEMA_VERSION`).

## Envelope (stamped on every event)
catalogVersion, studyMode ("adaptive" | "static"), demo (boolean), plus sessionId and participantId from the ZIA runtime. Demo events are excluded from exports unless opted in. With consent v3 every event is also uploaded to `study_uploads` (see docs/LOGIC_SEAMS.md).

- role (optional): researcher | participant, from the signed-in account. Researcher test sessions are excluded from `analyzeStudy` unless `includeResearcher`.

## Event types
session, calibration, gaze, aoi_visit, dwell, strategy, intent, gate, morph, ui, quality, assist — fields per `src/zia/lib/contracts.js`.

- IntentState: focus | struggle | abandon | idle | unknown.
- quality: { state: ok | poor | lost, prev, reasons: no_samples | low_rate | low_light | jitter | offscreen, metrics: { rateHz, jitterPx, offscreen, luma, n } }. Logged on every change; adaptation is paused while not ok. Lost tracking is never read as abandonment.
- UI actions (via `trackUI`): expand, collapse, reorder, highlight, revert, search_submit, search_suggestion_click, filter_change, sort_change, category_click, product_view, add_to_cart, wishlist_add, cart_open, checkout_start, checkout_step, details_open, details_dismiss, task_start ({ taskId }), task_complete ({ taskId, durationMs }), sus_submit ({ score, answers }), compare_add, compare_open, assist_accept, assist_dismiss, inspect_open, inspect_close.
- session (extra actions): consent ({ consentVersion }), adaptive_opt_out ({ on, assignedMode }: "Turn off adaptive UI" in Accessibility settings; the participant is listed as opted_out and left out of both arms).
- assist: { kind: compare | reassure | resume | price_hint | reading | filter | reorder | inspect, reason (comparison | struggle | gaze_without_action | idle | tab_return | gaze_return | gaze_dwell | page_entry), applied, ids?, scope?, aoiId?, detail?, suggestion? }. applied=false in the static arm (counterfactual).

Search keystrokes are never logged. Gaze data stays in this browser (localStorage); there is no server-side gaze storage.
