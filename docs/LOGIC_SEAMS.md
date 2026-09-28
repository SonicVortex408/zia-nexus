# Logic seams

Search the code for `LOGIC-SEAM:` to find each plug-in point. Status: STUB | PARTIAL | WIRED.

| Seam | File | Stage | Signature | Current behaviour | Called by → calls | Status |
| --- | --- | --- | --- | --- | --- | --- |
| GazeProvider / useGazeSetter | src/components/seams/GazeProvider.tsx | WebGazer | `useGazeSetter(): (s: {x,y,confidence,status} \| null) => void` | Mouse stand-in only under `?demo=1`; also sets telemetry `demo` flag and shows "Demo mode" badge | root layout → track() | PARTIAL |
| useGazeTracker | src/hooks/useGazeTracker.ts | WebGazer | `() => { status: "idle"\|"requesting"\|"denied"\|"ready", requestCamera(): Promise<void> }` | Pointer stands in for gaze | /calibrate → Kalman, hitTest, broker.publish | STUB |
| onPointCaptured | src/routes/_authenticated/calibrate.tsx | WebGazer | `(s: CapturedSample) => void` | No-op; page now requires consent | CalibrationGrid → (webgazer.recordScreenPosition) | STUB |
| createKalman2D | src/core/signal/kalman.ts | Kalman | `(params?) => { filter(p: Point): Point; reset(): void }` | Real scalar Kalman (placeholder tuning) | useGazeTracker | PARTIAL |
| hitTest | src/core/aoi/engine.ts | AOI engine | `(p: Point, root?) => AOIHit \| null` | Full DOM scan per call | useGazeTracker | PARTIAL |
| track | src/lib/telemetry.ts | Event queue | `(e: TelemetryEvent) => void` | Stamps catalogVersion/studyMode/demo, then no-op | SearchBox, GazeProvider → (broker/persistence) | STUB |
| filterForExport | src/lib/telemetry.ts | Event queue | `(events, includeDemo=false) => events` | Drops demo events by default, labels all | /admin export | WIRED |
| persistence | src/core/storage/persistence.ts | Event queue | `append / loadAll` | localStorage, capped | – | PARTIAL |
| dwell classifier | src/core/intent/dwell.ts | Dwell classifier | see file | 300–400 ms placeholder | – | PARTIAL |
| thresholds | src/core/intent/thresholds.ts | Intent states | see file | Placeholder rules | – | PARTIAL |
| useAdaptiveState | src/hooks/useAdaptiveState.ts | Intent states | `(productId: string) => "default" \| "expanded"` | Hardcoded "default" | ProductCard | STUB |
| ProductCard (read-only consumer) | src/components/commerce/ProductCard.tsx | Decision gate | reads useAdaptiveState | Details overlay inside image box; dev warnings for missing AOI attrs / rect change | shop, category, search, related, wishlist | WIRED (UI side) |
| decide / simulateCostDelta | src/core/gating/decision.ts | Decision gate | `(intent, adaptive) => UIAction \| null` | Placeholder cost check | – | PARTIAL |
| details overlay animation | src/components/commerce/ProductCard.tsx | GSAP morphing | – | CSS opacity transition | – | STUB |
| StudyModeProvider / assignStudyMode | src/components/seams/StudyMode.tsx | Decision gate (input) | `assignStudyMode(m): StudyMode`, `useStudyMode(): StudyMode` | sessionStorage, first assignment wins; `?mode=` only at /participant | root, participant | WIRED |
