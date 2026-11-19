# ZIA Nexus for Android

A [Capacitor](https://capacitorjs.com) app shell that opens the deployed site
(`https://zia-nexus.vercel.app`) full-screen, with the front camera available for gaze tracking.
Because the app loads the live site, web changes reach the app without a new APK.

## Install

Download `ZIA-Nexus.apk` from the **android-latest** release on GitHub, open it on the phone and
allow installs from this source when Android asks. Requires Android 7.0 or newer.

## Google sign-in

Google blocks sign-in inside app WebViews, so the app opens Google in a browser tab. Supabase returns
to `https://zia-nexus.vercel.app/app-callback` (always allowed, because it is on the Site URL's host),
and that page hands the session to the app through the deep link `in.ac.xavier.zianexus://auth-callback`.
The Supabase **Site URL** must be `https://zia-nexus.vercel.app`.

## Build

The **Android APK** GitHub Actions workflow builds and publishes the APK whenever `mobile/` changes
(or on demand from the Actions tab). To build locally you need Node 22, JDK 21 and the Android SDK:

```bash
cd mobile
npm ci
npm run build:apk   # → android/app/build/outputs/apk/debug/app-debug.apk
```

## Notes

- Webcam gaze tracking on a phone is less accurate than on a laptop: hold the phone steady at
  arm's length, in good light, and calibrate in the orientation you will use.
- The app is a debug build signed with the standard debug key, suitable for testing and demos,
  not for the Play Store. A release build needs a signing key.
