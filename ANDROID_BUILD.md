# PassengerLens Android App

A native **Capacitor Android Studio project** is included in the `/android/` directory (`com.passengerlens.india`), pre-configured with your custom app logo, adaptive launcher icons, dark splash screens, and the bundled PassengerLens web app.

## 1. One-Click Cloud APK via GitHub Actions (No Local Setup)
1. Push or sync this project to GitHub.
2. Open the **Actions** tab on GitHub and run **Build Android APK** (it also runs automatically on push).
3. Download **`PassengerLens-Android-APK`** (`app-debug.apk`) and install it on any Android phone.

## 2. Build Locally in Android Studio
```bash
npm install
npm run android:sync
npx cap open android
```
Then click **Build → Build Bundle(s) / APK(s) → Build APK(s)** (or **Generate Signed App Bundle** for Google Play).

## 3. Instant Install on Android Chrome (Zero Build)
Open your published app URL in Chrome on Android and tap **Install App** (or Chrome menu `⋮` → **Install app**).
