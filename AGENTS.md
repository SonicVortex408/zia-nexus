<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep reusable catalog and browser-persisted commerce state in client-safe `src/lib` modules so shop, product, search, and checkout routes share one source of truth.
- All gaze/intent/gating logic lives in `src/zia/` (vendored, do not rewrite); host code reaches it only via thin shims (useAdaptiveState, telemetry.ts, StudyMode, ZiaHost) — one implementation per stage.
- Keep protected commerce, study, account, and researcher pages under the existing `_authenticated` route gate; public information pages stay top-level for direct access and metadata.
- Logic seams live in `src/components/seams` (StudyMode, GazeProvider, DebugOverlay), `src/lib/telemetry.ts`, `src/hooks/useAdaptiveState.ts`, `src/lib/calibration.ts`; core logic plugs in there without touching layouts.
- Catalog, cart/wishlist/orders (`src/lib/store.ts`), and study session (`src/lib/study.ts`) are shared client-safe modules used by every commerce and study page.
- Product data lives only in `src/data/catalog.ts` (versioned, static seed); `src/lib/catalog.ts` holds UI helpers only — reproducible study corpus.
- Placeholder contacts/institution/ethics values live in `src/config/siteContent.ts` — single swap point before real participants.
- Researcher access uses `public.user_roles` + `has_role()` checked in server functions (`src/lib/admin.functions.ts`) — never profile flags or browser storage.
- Telemetry contract lives in `src/lib/telemetry.types.ts`; logic plug-in points are marked `// LOGIC-SEAM:` and listed in docs/LOGIC_SEAMS.md.
- Camera startup requires consent plus an explicit Start calibration action on `/calibrate`; completed tracking may continue only while the root-hosted runtime remains mounted — prevents surprise camera prompts on commerce routes.
