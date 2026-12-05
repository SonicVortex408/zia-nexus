# ZIA Nexus

> **Sees hesitation. Helps without interrupting.**
> A gaze-aware online shop that notices when a shopper is stuck between products and offers help only at that moment, using an ordinary webcam.

**Live app:** https://zia-nexus.vercel.app

**Team SherlockCodes** · Riya Pataskar · Xavier Institute of Engineering, Mumbai · *Innovate India Hackathon 2026, Round 1*

---

## The problem

About 7 in 10 online shopping carts are abandoned. Many shoppers aren't leaving for lack of interest. They're stuck, flicking between two similar products. A website only sees clicks and scrolls, so it can't tell that someone is hesitating.

## What ZIA Nexus does

ZIA Nexus turns the webcam into a sense of **attention**:

1. **Calibrate:** a 13-dot calibration fits a correction model for each user.
2. **Track:** the raw gaze is cleaned up with an outlier gate, a Kalman filter, a fixation stabiliser and a 1€ filter.
3. **Understand:** dwell time, revisits and back-and-forth transitions between product cards show how the shopper is searching and whether they are focused, struggling or about to leave.
4. **Decide:** a cost model predicts how many seconds help would save. A safety gate allows a change only when that saving is real and the shopper isn't in the middle of an action.
5. **Adapt:** the relevant cards morph in place (GSAP) into a **side-by-side comparison** of exactly the products being weighed up.

**Privacy:** all video and gaze processing runs in the browser. No camera frames ever leave the device.

## Features

- **Adaptive shop:** gaze-driven comparison reveals, a gaze bubble and a tracking-quality monitor (ok / poor / lost).
- **Static shop:** the same store without adaptations, used as the control condition for A/B studies.
- **Study flow:** consent → calibration → tasks → SUS questionnaire → debrief, with event telemetry for every stage.
- **Researcher dashboard** (`/admin`, role-protected): A/B analysis covering Welch's t-test, Cohen's d and Mann–Whitney U, plus participant data export.
- **Full storefront:** search, categories, product pages with 3D models and price history, wishlist, cart and checkout.
- **Mobile:** responsive layout for phones, and an Android app (Capacitor) with in-app Google sign-in.
- **Accessibility:** large text, larger tap targets and an option to turn adaptations off, plus a fallback page when no webcam is available.

## Tech stack

| Layer | Technology |
|---|---|
| App | React 19, TanStack Start / Router / Query, TypeScript |
| Build and server | Vite 8, Nitro (deployed on Vercel) |
| UI | Tailwind CSS 4, Radix UI, lucide-react, sonner |
| Motion and 3D | GSAP, Motion, three.js, react-three-fiber, drei |
| Charts | Recharts |
| Gaze capture | WebGazer (self-hosted) with TensorFlow.js FaceMesh |
| Gaze engine | Framework-free JavaScript in `src/zia/lib`, built from pure functions and replayable without a webcam |
| Backend | Supabase (PostgreSQL, Auth with Google, Row-Level Security) |
| Mobile | Capacitor 8 (Android), built by GitHub Actions |
| Quality | Vitest, ESLint, Prettier, Zod event contracts |

## Gaze pipeline

```
Webcam → WebGazer (FaceMesh + ridge regression)
  → calibration correction (identity / affine / cubic, chosen by leave-one-out error) + click-drift RBF field
  → outlier gate + Kalman filter → fixation stabiliser / 1€ filter
  → area of interest (product card)
  → scanpath · dwell · search strategy · intent · shopping stage
  → cost model (predicted seconds saved) → decision gate → adaptive UI (GSAP card morph)
  → telemetry → event queue → study corpus → A/B analysis
```

All thresholds live in [`src/zia/lib/config.js`](src/zia/lib/config.js). The engine is documented in [`src/zia/README.md`](src/zia/README.md).

## Project structure

```
src/
  routes/            Pages (file-based routing); _authenticated/ holds the shop, study and dashboard
  zia/               Gaze engine (lib/), its React hooks and components
  components/        Storefront, landing page and UI kit
  lib/               Catalog, search, cart, study and telemetry helpers
supabase/            Database setup SQL (profiles, roles, study uploads, RLS)
mobile/              Capacitor Android shell (see mobile/README.md)
docs/                Telemetry contract, researcher role, logic seams
.github/workflows/   Android APK build
```

## Running locally

You need Node.js 20 or later and npm.

```sh
git clone https://github.com/SonicVortex408/zia-nexus.git
cd zia-nexus
npm install
cp .env.example .env      # fill in your Supabase URL and publishable key
npm run dev               # http://localhost:8080
```

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npx vitest run` | Unit tests (Vitest is fetched on first run) |

The webcam needs a secure context, so use `localhost` or HTTPS.

## Backend (Supabase)

1. **Database:** in the Supabase SQL Editor, run [`supabase/setup.sql`](supabase/setup.sql). It creates `profiles`, `user_roles` and `has_role()` with row-level security, and is safe to re-run. Then run [`supabase/study-uploads.sql`](supabase/study-uploads.sql) for central study recordings.
2. **Google sign-in:** go to Authentication → Sign In / Providers → Google and paste the Client ID and Secret from a Google Cloud OAuth client. In Google Cloud, set the authorised redirect URI to `https://<project-ref>.supabase.co/auth/v1/callback`.
3. **Redirect URLs:** go to Authentication → URL Configuration. Set the Site URL to your deployed domain and add `http://localhost:8080/auth` and your domain's `/auth` to the Redirect URLs.
4. **Researcher access:** sign in once, then run the commented `INSERT INTO public.user_roles …` at the bottom of `setup.sql` with your email. See [`docs/RESEARCHER_ROLE.md`](docs/RESEARCHER_ROLE.md).

`.env` holds only public values (the URL and publishable key). Never commit the Supabase secret key. If a server task ever needs it, set it only in your hosting provider's environment settings.

## Deployment

- **Web:** deployed on Vercel. Set the `SUPABASE_*` and `VITE_SUPABASE_*` variables from `.env.example` in the Vercel project settings. The server values are needed for the researcher dashboard check.
- **Android:** the **Android APK** workflow in GitHub Actions builds the app and attaches the APK to a release. The app loads the live site and returns Google sign-in to the app through `/app-callback`. See [`mobile/README.md`](mobile/README.md).

## Research basis

The design builds on WebGazer (Papoutsaki et al., IJCAI 2016), the Kalman filter (Kalman, 1960), I-DT fixation identification (Salvucci & Goldberg, ETRA 2000), the 1€ filter (Casiez et al., CHI 2012), visual search models for menus (Bailly et al., 2014) and model-based adaptive UIs (Todi et al., 2021).
