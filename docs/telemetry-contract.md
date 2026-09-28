# Telemetry contract

Source of truth: `src/lib/telemetry.types.ts` (types + zod `telemetryEventSchema`). `src/core/events/schema.ts` re-exports it.

## Envelope (stamped on every event by `track()`)
| Field | Type | Meaning |
| --- | --- | --- |
| catalogVersion | string | `CATALOG_VERSION` from `src/data/catalog.ts` (currently `1.0.0`) |
| studyMode | "adaptive" \| "static" | Session mode, locked at participant setup (sessionStorage `nexus.studyMode.v1`) |
| demo | boolean | `true` while `?demo=1` is active. Demo events are excluded from exports unless opted in |

## GazeEvent (`type: "gaze"`)
t (ms, performance.now), x, y (viewport px, filtered), raw? {x,y} (unfiltered), aoiId?, aoiType? (from `data-aoi-*`).

## IntentEvent (`type: "intent"`)
t, aoiId, state ("focus"|"struggle"|"abandon"|"idle"), pattern ("serial"|"foraging"|"recall"|"unknown"), dwellMs.

## UIAction (`type: "ui"`)
t, action, aoiId, reason (shown to user, ≤240 chars), query?, resultCount?, productId?.
Actions: expand, collapse, reorder, highlight, revert, search_submit, search_suggestion_click.

Search events: `search_submit` {query, resultCount}; `search_suggestion_click` {query, productId, resultCount}. Keystrokes are never logged.

Note: the discriminator is `"ui"` (not `"UIAction"`) so existing core code keeps working.
