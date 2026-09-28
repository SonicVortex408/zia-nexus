# NEXUS production frontend plan

## Goal
Turn the current prototype into a cohesive, production-ready NEXUS research storefront. The landing page will match the supplied GUCCIMAZE-inspired reference: near-black, editorial, industrial, liquid-chrome accents, oversized typography, a full-bleed interactive WebGL scene, and restrained motion. The existing `/shop` layout and product grid structure stay intact; only the requested account, navigation, adaptive-state, and usability layers are added.

## 1. Foundation and shared experience
- Extend the semantic design tokens for the monochrome/chrome visual language, accessible focus states, reduced motion, and responsive typography.
- Add a shared storefront shell for consistent NEXUS branding, account identity, search, cart access, accessibility settings, and responsive navigation.
- Keep the existing Google authentication and profile-backed display name behavior.
- Add route-level metadata, loading/empty/error states, custom 404 recovery, and mobile-safe layouts to every new page.

## 2. Immersive landing page
- Rebuild `/` around the supplied reference: compact technical eyebrow, oversized “The interface watches you think.” statement, supporting research copy, minimal pipeline CTA, vertical technical index, and live system-status details.
- Replace the framed laptop preview with a full-bleed React Three Fiber scene featuring reflective electronics-inspired forms, local environment lighting, pointer response, and scroll-driven camera/object choreography.
- Use GSAP ScrollTrigger for progressive story beats and side-copy transitions, with a no-motion fallback.
- Add featured product previews and visible ZIA/privacy status without turning the page into a generic marketing template.

## 3. Shop modifications without changing its layout
- Preserve the current header, hero, sidebar, catalog grid, trust bar, and footer positions.
- Make category, price, rating, sort, search, and mobile filters work against the current catalog.
- Keep AOI attributes on every product card and add interruptible adaptive card states using GSAP `overwrite: "auto"`.
- Add subtle “why this changed” indicators, a gaze-debug toggle, live/static mode status, and an accessibility control to disable adaptive behavior.
- Wire product cards, quick-add, cart count, account access, and product navigation while retaining the existing visual grid.

## 4. Commerce pages and flows
- Add category routes for Audio, Wearables, Workspace, Accessories, and New Arrivals.
- Add product detail pages with gallery, specifications, reviews, related items, wishlist, and add-to-cart behavior.
- Add search results plus a keyboard-accessible search dialog.
- Add a cart drawer and routed checkout steps for Shipping, Payment, Review, and Confirmation using safe demo checkout state; no live payment processor will be implied.
- Add account overview, order history/detail, addresses, payment-method placeholders, wishlist, and password-reset flow.
- Add Help/FAQ, Shipping & Returns, Contact, Store Locator, Order Tracking, About, Careers, Journal, Press, Privacy, Terms, and Cookies pages.

## 5. Research and ZIA workflow
- Add informed consent and webcam rationale before calibration.
- Upgrade calibration into a reusable overlay with 9-point progress, retry, permission-denied fallback, and accuracy-ready state.
- Add participant setup with generated/manual participant ID and visible A/B assignment from the existing profile study group.
- Add task scenarios with instructions, start/finish timing, and completion state.
- Add SUS questionnaire, qualitative feedback, debrief, local data export, and instant local data deletion.
- Add privacy/data center and webcam-fallback screens.
- Add an authenticated researcher dashboard shell for session balance and JSON exports. Administrative authorization will use a separate role table and server validation rather than profile data or browser storage.

## 6. Logic boundaries
- Keep UI in routes/components and pure research logic in `src/core`.
- Complete the typed event broker, bounded queue, Kalman smoothing, cached AOI mapping, dwell classification, intent thresholds, Bailly-pattern interface, simulation gate, persistence, and A/B instrumentation.
- Keep webcam/gaze provider integration behind `useGazeTracker`; preserve pointer simulation as an explicit fallback for development and denied-camera sessions.
- Add typed cart, catalog, research-session, accessibility, and ZIA stores with browser persistence where appropriate.
- Keep raw gaze/video local by default; persist or export only the explicit research event payloads described in consent.

## 7. Data and security
- Use the existing profile and study-group setup.
- Add only the backend records needed for account data and research sessions, each with explicit grants and row-level access controls.
- Store administrator roles in a dedicated roles table and validate them on the server.
- Do not seed user data on page load and do not expose private keys or privileged operations to the browser.

## 8. Verification
- Verify public, signed-in, calibration, shopping, cart, checkout, study, and researcher flows in the browser.
- Test desktop and mobile breakpoints, keyboard navigation, reduced motion, camera denial, empty states, and direct route refreshes.
- Confirm the WebGL scene is visible, framed correctly, moving, and error-free; confirm the current shop grid remains structurally unchanged.
- Resolve build, runtime, console, and network errors before completion.

## Technical notes
- The project remains on TanStack Start and file-based routing; the requested Next.js-style page hierarchy will be implemented with the project’s supported routing system.
- React Three Fiber remains client-only. New 3D models/assets will be local project assets or generated assets, never runtime CDN dependencies.
- Cart and checkout are functional prototype flows unless a payment provider is requested separately.
- The work will be delivered in coherent milestones tracked in `roadmap.md`, with the app kept runnable after each milestone.
