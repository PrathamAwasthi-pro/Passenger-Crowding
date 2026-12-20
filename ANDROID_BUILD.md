# Build PassengerLens as an Android App

This workspace is a Web (React + Vite + Express) project and does not have Java or the Android SDK installed, so an `.apk` binary cannot be compiled inside this container. The project is already fully prepared to run and package as an Android app in three ways:

## Option 1: Install Directly on Android (Instant — No Build Needed)
PassengerLens is already a complete installable **Progressive Web App (PWA)** with your custom logo (`192×192`, `512×512`, and Android maskable icons), standalone launch mode, and offline caching.
1. Publish the app from AI Studio and open the published link in **Chrome on Android**.
2. Tap **Install App** inside the app (or Chrome menu `⋮` → **Install app** / **Add to Home screen**).

## Option 2: Download an APK / Play Store AAB with PWABuilder (No Android Studio)
1. Publish your app so the latest icons and manifest are live.
2. Open [pwabuilder.com](https://www.pwabuilder.com/) and paste your published URL:
   `https://ais-pre-dkmiqquwe2il7te4hwfhf2-641876739338.asia-northeast1.run.app`
3. Click **Package for stores → Android → Generate Package** to download a ready-to-install `.apk` and Google Play `.aab` (Trusted Web Activity).

## Option 3: Build a Native Capacitor Android Project in Android Studio
`capacitor.config.ts` is already configured in the root of this project.
```bash
npm install
npm run build
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap add android
npx cap sync android
npx cap open android
```
From Android Studio, choose **Build → Build Bundle(s) / APK(s) → Build APK(s)** (or **Generate Signed App Bundle** for Google Play).
