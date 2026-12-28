# Study Sathi — Standalone Android APK Build Guide

The complete native Capacitor Android project is ready inside the `/android` folder of this repository.

## Project Configuration Summary
- **App Name:** Study Sathi
- **Package ID:** `com.studysathi.app`
- **Minimum Android Version:** Android 10 (API 29)
- **Target / Compile SDK:** Android 15 (API 35)
- **Icons & Splash Screen:** Generated across all densities (`mdpi`–`xxxhdpi`, Navy `#172554`)
- **Permissions Configured:** `INTERNET`, `ACCESS_NETWORK_STATE`, `POST_NOTIFICATIONS`, `WAKE_LOCK`, `VIBRATE`, `READ_MEDIA_IMAGES`, `READ_EXTERNAL_STORAGE` (maxSdk 32)
- **Native Integrations:** Hardware/gesture back button navigation, Navy status bar, Splash screen auto-hide
- **Firebase Connectivity:** Uses `firebase-applet-config.json` bundled in the app with Auth persistence, Firestore offline cache, and Firebase Storage

---

## Option A: Build Signed Release APK in Android Studio (Local PC)

1. Export or clone this project onto a computer with **Node.js 22**, **JDK 21**, and **Android Studio**.
2. Install dependencies, build the web bundle, and sync the Android project:
   ```bash
   npm install
   npm run build
   npx cap sync android
   ```
3. Generate your release signing keystore (keep this file and passwords private!):
   ```bash
   keytool -genkey -v -keystore android/study-sathi-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias studysathi
   ```
4. Copy `android/keystore.properties.example` to `android/keystore.properties` and enter your keystore passwords.
5. Open Android Studio:
   ```bash
   npx cap open android
   ```
   Or build directly from terminal:
   ```bash
   cd android
   ./gradlew assembleRelease
   ```
   - **Signed Release APK output:** `android/app/build/outputs/apk/release/app-release.apk`
   - **Debug APK output (optional):** `./gradlew assembleDebug` → `android/app/build/outputs/apk/debug/app-debug.apk`

---

## Option B: Build APK Automatically in GitHub Actions (No Android Studio Needed)

1. Sync this repository to GitHub.
2. (Optional, for a **signed** release APK) Add these 4 Repository Secrets in **Settings → Secrets and variables → Actions**:
   - `ANDROID_KEYSTORE_BASE64` — base64 string of `study-sathi-release.jks`
   - `ANDROID_KEYSTORE_PASSWORD`
   - `ANDROID_KEY_ALIAS` (`studysathi`)
   - `ANDROID_KEY_PASSWORD`
3. Open the **Actions** tab, select **Build Study Sathi Android APK**, and run it.
4. Download **StudySathi-release-apk** (or **StudySathi-debug-apk**) directly from the completed run artifacts.

---

## Install the APK on Both Android Phones (Abhishek & Amrisha)

1. Copy `app-release.apk` (or `app-debug.apk`) to both phones via USB, WhatsApp, or Drive.
2. Tap the APK file on each phone. When prompted, allow **Install unknown apps** for your file manager or browser.
3. Open **Study Sathi** on Phone 1 and Phone 2.
4. Log in with **two separate accounts**:
   - **Important for APK WebView:** In **Firebase Console → Authentication → Sign-in method**, enable **Email/Password** so Abhishek and Amrisha can sign in reliably inside the standalone Android APK WebView (Google pop-up sign-in is often blocked inside embedded Android WebViews).
   - Enable **Firebase Storage** and paste rules from `storage.rules` if you want cloud PDF backup across both phones.
5. Connect both phones using the **Study Partner invitation code** in **Settings**.
