/**
 * Bridge to the Android app shell (mobile/, Capacitor). The app loads this website in a WebView and injects
 * `window.Capacitor`; in a normal browser none of this exists and every helper is a no-op.
 *
 * Google refuses sign-in inside embedded WebViews, so in the app the OAuth page opens in a browser tab
 * (Custom Tab) and returns through the deep link below, which the app hands back to the page.
 * The deep link must be listed under Supabase → Authentication → URL Configuration → Redirect URLs.
 */
export const NATIVE_AUTH_CALLBACK = "in.ac.xavier.zianexus://auth-callback";

type NativeBridge = {
  isNativePlatform?: () => boolean;
  nativePromise?: (plugin: string, method: string, options?: unknown) => Promise<unknown>;
  addListener?: (
    plugin: string,
    event: string,
    cb: (data: { url?: string }) => void,
  ) => { remove: () => Promise<void> };
};

const bridge = (): NativeBridge | undefined =>
  typeof window === "undefined"
    ? undefined
    : (window as unknown as { Capacitor?: NativeBridge }).Capacitor;

export const isNativeApp = () => !!bridge()?.isNativePlatform?.();

export async function openInAppBrowser(url: string) {
  await bridge()?.nativePromise?.("Browser", "open", { url });
}

export async function closeInAppBrowser() {
  try {
    await bridge()?.nativePromise?.("Browser", "close", {});
  } catch {
    /* already closed */
  }
}

/** Calls `handler` with the full deep link when the app is opened through the sign-in callback. */
export function onNativeAuthCallback(handler: (url: string) => void): () => void {
  const sub = bridge()?.addListener?.("App", "appUrlOpen", (data) => {
    if (data?.url?.startsWith(NATIVE_AUTH_CALLBACK)) handler(data.url);
  });
  return () => void sub?.remove();
}

/** Tokens or code from a callback URL (implicit flow puts them in the fragment, PKCE in the query). */
export function parseAuthCallback(url: string) {
  const u = new URL(url.replace(/^[^:]+:\/\//, "https://callback/"));
  const params = new URLSearchParams(u.hash.replace(/^#/, ""));
  u.searchParams.forEach((v, k) => params.set(k, v));
  return {
    accessToken: params.get("access_token"),
    refreshToken: params.get("refresh_token"),
    code: params.get("code"),
    error: params.get("error_description") ?? params.get("error"),
  };
}
