# Core Logic Layer (no UI here)

Frontend lives in `src/routes`, `src/components`, `src/hooks`. Everything in `src/core` is pure TypeScript
with no React imports, so each module can be built and unit-tested independently.

| Module | Timeline task | Owner | Status |
| --- | --- | --- | --- |
| `events/schema.ts` | GazeEvent / IntentEvent / UIAction schema + taxonomy | Me | Types done, validation TODO |
| `events/broker.ts` | In-memory event broker + atomic gaze queue | Me | Interface + stub |
| `storage/persistence.ts` | localStorage serialization, batch writing, JSON export | Joshua / Sarah | Stub |
| `signal/kalman.ts` | Linear Kalman filter, jitter reduction | Sarah | Stub (pass-through) |
| `aoi/engine.ts` | Debounced getBoundingClientRect gaze-to-DOM intersection | Sarah | Stub |
| `intent/dwell.ts` | 300–400ms dwell classifier (Midas Touch) | Sarah | Stub |
| `intent/bailly.ts` | Bailly et al. serial/foraging/recall detection | Me | Stub |
| `intent/thresholds.ts` | Focus / Struggle / Abandon evaluator | Joshua | Stub |
| `gating/decision.ts` | Decision gating + simulate-before-morph cost delta | Me / Sarah | Stub |
| `ab/abTest.ts` | Adaptive ZIA vs static baseline assignment | Me | Reads `profiles.study_group` |

Frontend gaps that plug into this layer (search for `TODO(core)`):
- `src/hooks/useGazeTracker.ts` — WebGazer.js integration (Sarah)
- `src/routes/_authenticated/calibrate.tsx` — 9-point calibration flow (Joshua)
- `src/components/landing/GazeLaptop.tsx` — swap pointer for filtered gaze
- Product cards in `/shop` already carry `data-aoi-type` / `data-aoi-id`
