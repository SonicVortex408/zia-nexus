import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Eye } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  closeInAppBrowser,
  isNativeApp,
  onNativeAuthCallback,
  openInAppBrowser,
  parseAuthCallback,
} from "@/lib/nativeApp";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — Nexus Adaptive Market" },
      { name: "description", content: "Sign in or create your Nexus account with Google to try the gaze-adaptive marketplace." },
      { property: "og:title", content: "Sign in — Nexus Adaptive Market" },
      { property: "og:description", content: "Sign in or sign up with Google in one click." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/shop", replace: true });
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      if (session) navigate({ to: "/shop", replace: true });
    });
    // Android app: Google returns through the deep link; finish the sign-in inside the app.
    const offNative = onNativeAuthCallback(async (url) => {
      await closeInAppBrowser();
      const cb = parseAuthCallback(url);
      const { error } = cb.code
        ? await supabase.auth.exchangeCodeForSession(cb.code)
        : cb.accessToken && cb.refreshToken
          ? await supabase.auth.setSession({
              access_token: cb.accessToken,
              refresh_token: cb.refreshToken,
            })
          : { error: new Error(cb.error ?? "missing tokens") };
      if (error) {
        setError("Google sign-in didn't complete. Please try again.");
        setLoading(false);
      }
    });
    return () => {
      sub.subscription.unsubscribe();
      offNative();
    };
  }, [navigate]);

  async function handleGoogle() {
    setError(null);
    setLoading(true);
    // Supabase redirects to Google and back to /auth; the session listener above then forwards to /shop.
    if (isNativeApp()) {
      // Google blocks sign-in inside app WebViews: open it in a browser tab. Supabase returns to /app-callback
      // on this site (always allowed), which hands the session to the app through its deep link.
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/app-callback`, skipBrowserRedirect: true },
      });
      if (data?.url) await openInAppBrowser(data.url);
      else if (error) {
        setError("Google sign-in didn't complete. Please try again.");
        setLoading(false);
      }
      return;
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth` },
    });
    if (error) {
      setError("Google sign-in didn't complete. Please try again.");
      setLoading(false);
    }
  }

  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden bg-ink px-4">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_70%_20%,var(--amber-glow),transparent)] opacity-60" />
      <Link to="/" className="absolute left-6 top-6 inline-flex items-center gap-2 text-sm text-surface/70 hover:text-surface">
        <ArrowLeft className="h-4 w-4" /> Back
      </Link>
      <div className="glass-dark relative w-full max-w-sm rounded-3xl p-8 text-center">
        <div className="mx-auto mb-6 grid h-12 w-12 place-items-center rounded-2xl bg-surface/10">
          <Eye className="h-6 w-6 text-surface" />
        </div>
        <h1 className="text-3xl font-semibold tracking-tight text-surface">Welcome to Nexus</h1>
        <p className="mt-2 text-sm text-surface/60">Sign in or create an account — one click, no password.</p>
        <button
          onClick={handleGoogle}
          disabled={loading}
          className="pill mt-8 flex w-full items-center justify-center gap-3 bg-surface px-5 py-3 text-sm font-semibold text-ink transition hover:opacity-90 disabled:opacity-60"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden>
            <path fill="currentColor" d="M21.35 11.1H12v2.9h5.35c-.23 1.5-1.7 4.4-5.35 4.4-3.22 0-5.85-2.66-5.85-5.95S8.78 6.5 12 6.5c1.83 0 3.06.78 3.76 1.45l2.56-2.47C16.7 3.96 14.56 3 12 3 6.98 3 3 7.03 3 12s3.98 9 9 9c5.2 0 8.64-3.65 8.64-8.8 0-.6-.07-1.05-.29-1.1Z" />
          </svg>
          {loading ? "Connecting…" : "Continue with Google"}
        </button>
        {error && <p className="mt-4 text-sm text-destructive">{error}</p>}
        <p className="mt-6 text-xs text-surface/40">New here? Continuing creates your account automatically.</p>
      </div>
    </main>
  );
}
