# Telemetry contract

Sources of truth: `src/lib/telemetry.types.ts` (TS + zod) and `src/zia/lib/contracts.js` (runtime schema, `SCHEMA_VERSION`).

## Envelope (stamped on every event)
catalogVersion, studyMode ("adaptive" | "static"), demo (boolean), plus sessionId and participantId from the ZIA runtime. Demo events are excluded from exports unless opted in.

## Event types
session, calibration, gaze, aoi_visit, dwell, strategy, intent, gate, morph, ui — fields per `src/zia/lib/contracts.js`.

- IntentState: focus | struggle | abandon | idle | unknown.
- UI actions (via `trackUI`): expand, collapse, reorder, highlight, revert, search_submit, search_suggestion_click, filter_change, sort_change, category_click, product_view, add_to_cart, wishlist_add, cart_open, checkout_start, checkout_step, details_open, details_dismiss, task_start, task_complete.

Search keystrokes are never logged. Gaze data stays in this browser (localStorage); there is no server-side gaze storage.
