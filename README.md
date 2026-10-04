# Aura Marketplace

> Intent-Driven UX that intercepts micro-hesitations to drastically reduce cart abandonment and decision paralysis.

Build static e-commerce product grid UI using Tailwind CSS, create responsive card components, implement CSS Grid layout system. Make it as a marketplace domain e commerce platform. It should be like amazon but original and fluid.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://auramarketplace.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/b2553a03-2f65-4cf0-9771-c59a472892fc).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Backend (self-managed Supabase)

The app uses its own Supabase project (`mbjystodyfoggkckxthu`), not Lovable Cloud.

1. **Database**: open Supabase → SQL Editor, paste [`supabase/setup.sql`](supabase/setup.sql) and run it. This creates `profiles`, `user_roles` and `has_role()` with row-level security. The script is safe to re-run.
2. **Google sign-in**: Supabase → Authentication → Sign In / Providers → Google. Enable it and paste the Client ID and Secret from a Google Cloud OAuth client. In Google Cloud, set the authorised redirect URI to `https://mbjystodyfoggkckxthu.supabase.co/auth/v1/callback`.
3. **Redirect URLs**: Supabase → Authentication → URL Configuration. Set the Site URL to your deployed domain and add `http://localhost:8080/auth` (plus your domain's `/auth`) to Redirect URLs.
4. **Researcher access**: sign in to the app once, then run the commented `INSERT INTO public.user_roles …` at the bottom of `setup.sql` with your email.

`.env` holds only public values (URL and publishable key). The app never needs the secret key. Keep it out of the repo, and set it only in your hosting provider's settings if a future server task needs it. See `.env.example`.
