# MedChain Android Application (`com.medchain.healthcare`)

Production-ready Capacitor Android application wrapping the live **AegisHealth / MedChain** blockchain healthcare ecosystem (`https://aegishealth-web.onrender.com`) with native Android capabilities, while keeping the existing website, backend, Render deployment, and Supabase database untouched.

## App Metadata
- **App Name:** MedChain
- **Application ID:** `com.medchain.healthcare`
- **Version:** `1.0.0` (`versionCode: 1`)
- **Min SDK:** API 22 (Android 5.1)
- **Target / Compile SDK:** API 34 (Android 14)

## Features Preserved & Native Enhancements
- **All 5 Stakeholder Portals:** Patient (`PAT-ID` + OTP), Doctor (`DOC-ID` + 2FA), Pathology Lab (`LAB-ID`), Pharmacy (`PHM-ID`), and Super Admin (`GOV-ID` + MFA).
- **Native Android Integration:**
  - Dark healthcare StatusBar & NavigationBar (`#020617`).
  - Branded Splash Screen & Launcher Icons across all DPI buckets (`mdpi`–`xxxhdpi`).
  - Hardware Back-Button history navigation.
  - HTTPS-only enforcement (`usesCleartextTraffic="false"`, `MIXED_CONTENT_NEVER_ALLOW`).
  - `allowBackup="false"` to protect sensitive medical data.
  - Offline detection fallback (`www/offline.html`) with one-tap retry and India `112` / `102` emergency guidance.
  - Runtime permissions for Camera, Gallery/Media uploads, Network State, and Notifications.

## Building Locally (Android Studio / Gradle)
Prerequisites: **JDK 17+** and **Android SDK (API 34)**.
```bash
cd medchain-android
npm install
npx cap sync android
cd android
./gradlew assembleDebug          # Outputs app/build/outputs/apk/debug/app-debug.apk
./gradlew assembleRelease        # Outputs app/build/outputs/apk/release/app-release.apk
./gradlew bundleRelease          # Outputs app/build/outputs/bundle/release/app-release.aab
```

## Release Signing (Never Commit Keystore to Git!)
Create a local keystore (kept outside Git):
```bash
keytool -genkey -v -keystore medchain-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias medchain
```
Either create `medchain-android/android/keystore.properties` (gitignored):
```properties
storeFile=medchain-release.jks
storePassword=YOUR_STORE_PASSWORD
keyAlias=medchain
keyPassword=YOUR_KEY_PASSWORD
```
Or configure GitHub Repository Secrets for automated CI/CD releases:
- `ANDROID_KEYSTORE_BASE64`
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS`
- `ANDROID_KEY_PASSWORD`

## Google Play Store Submission Checklist
1. Create an app in **Google Play Console** (`MedChain`, `com.medchain.healthcare`).
2. Upload the signed `medchain-release.aab` from GitHub Actions artifacts or `android/app/build/outputs/bundle/release/app-release.aab`.
3. Complete **Data Safety** & **Health Apps** declarations:
   - Declare encrypted-in-transit (`HTTPS/TLS`) medical data, patient consent controls, and account deletion support.
   - Link your hosted Privacy Policy URL.
4. Upload app icon (`512x512`) and phone/tablet screenshots.
5. Submit for Google Play review (the app is **not** published on Play Store until review completes).
