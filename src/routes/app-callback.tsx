import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Eye } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { NATIVE_AUTH_CALLBACK, parseAuthCallback } from "@/lib/nativeApp";

// Android app sign-in finishes here, in the browser tab the app opened for Google.
// Supabase always accepts this return address (same host as the Site URL), so the app does not depend on its
// deep link being on Supabase's redirect allow-list. The page forwards the tokens to the app through the deep
// link, with a button as a fallback because Chrome may only open apps after a tap.
// Captured when the module loads, before the Supabase client can read and clear the URL fragment.
const initialCallback =
  typeof window === "undefined" ? "" : window.location.hash || window.location.search;

export const Route = createFileRoute("/app-callback")({
  head: () => ({
    meta: [{ title: "Returning to the app — Nexus" }, { name: "robots", content: "noindex" }],
  }),
  component: AppCallback,
});

function AppCallback() {
  const navigate = useNavigate();
  const [callback] = useState(() =>
    typeof window === "undefined"
      ? ""
      : initialCallback || window.location.hash || window.location.search,
  );
  const parsed = parseAuthCallback(`${NATIVE_AUTH_CALLBACK}${callback}`);
  const ok = !!(parsed.code || (parsed.accessToken && parsed.refreshToken));
  const deepLink = `${NATIVE_AUTH_CALLBACK}${callback}`;

  useEffect(() => {
    if (ok) window.location.replace(deepLink);
  }, [ok, deepLink]);

  async function continueHere() {
    if (parsed.accessToken && parsed.refreshToken)
      await supabase.auth.setSession({
        access_token: parsed.accessToken,
        refresh_token: parsed.refreshToken,
      });
    navigate({ to: "/shop", replace: true });
  }

  return (
    <main className="grid min-h-screen place-items-center bg-ink px-4">
      <div className="glass-dark w-full max-w-sm rounded-3xl p-8 text-center">
        <div className="mx-auto mb-6 grid h-12 w-12 place-items-center rounded-2xl bg-surface/10">
          <Eye className="h-6 w-6 text-surface" />
        </div>
        {ok ? (
          <>
            <h1 className="text-2xl font-semibold tracking-tight text-surface">You're signed in</h1>
            <p className="mt-2 text-sm text-surface/60">Opening the ZIA Nexus app…</p>
            <a
              href={deepLink}
              className="pill mt-8 flex w-full items-center justify-center bg-surface px-5 py-3 text-sm font-semibold text-ink"
            >
              Return to the ZIA Nexus app
            </a>
            <button
              type="button"
              onClick={continueHere}
              className="mt-4 text-xs text-surface/50 underline underline-offset-2"
            >
              Not using the app? Continue in this browser
            </button>
          </>
        ) : (
          <>
            <h1 className="text-2xl font-semibold tracking-tight text-surface">
              Sign-in didn't complete
            </h1>
            <p className="mt-2 text-sm text-surface/60">{parsed.error ?? "Please try again."}</p>
            <Link
              to="/auth"
              className="pill mt-8 flex w-full items-center justify-center bg-surface px-5 py-3 text-sm font-semibold text-ink"
            >
              Back to sign in
            </Link>
          </>
        )}
      </div>
    </main>
  );
}
