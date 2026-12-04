# GRIMSLY Android v2.0 — first standalone build kit

Grimsly is a personal drum & bass / hip-hop beat studio, built from the v1.8 web source.
This project packages the whole app locally inside an Android APK using Capacitor 8. It includes the Grimsly G launcher icon and the existing sample/SF2 assets.
**Music production runs on the phone; Cloudflare and an internet connection are not required for normal playback.**
Only external WAM plugins and external sample-bank links need network access.

## Build an APK with GitHub Actions (no Android Studio on your PC)

1. Create an **empty private GitHub repo** named `grimsly`. Do not initialize it with a README.
2. Upload the **contents** of this directory to the repository, including `.github/workflows/android-apk.yml` (the workflow file must not be omitted).
3. On GitHub, open **Actions → Build Grimsly Android APK → Run workflow**, or push to `main`.
4. After a successful build, open the workflow run and download **Grimsly-Android-debug-APK** from its Artifacts section.
5. Extract `app-debug.apk` from the downloaded workflow artifact ZIP. Open the APK on Android and approve installation from that source.

This first pipeline creates a **debug-signed APK**, suitable for testing and private side-loading. It is not a production-signed build.
**Important:** fresh GitHub runners can use different debug-signing certificates, so an APK from a later run may not install as an update over an earlier one. Do not uninstall the first app casually if its on-device projects matter; uninstalling deletes app data. A dedicated persistent release-signing key is the next packaging task.

## Build locally on PC with Android Studio

Requirements: Node.js >=22, JDK 21, Android SDK platform 36 (via Android Studio), npm.

```bash
npm install
npm run verify
npx cap add android
npm run android:sync
cd android
./gradlew assembleDebug
```

Android APK output: `android/app/build/outputs/apk/debug/app-debug.apk`.
For future code changes, edit files under `www/`, then run `npm run android:sync` and rebuild.

## First real phone test

- Open in airplane mode. Verify sound works without network.
- Use piano-roll tap preview and Play/Stop. Check 174 BPM timing and playheads.
- Import a WAV or ZIP drum kit, assign samples to 24 pads, audition the keys, then reload the app.
- Create notes on two tracks; close/reopen to check autosave/recovery.
- Test microphone recording; approve Android microphone permission if requested.
- Export a WAV; verify it opens in Android's audio/file app.
- Try headphones and Bluetooth separately; Bluetooth generally has greater latency.

## Scope and limitations

- **This is a real installable Android app container**, but audio still uses the embedded Android WebView's Web Audio engine, not native Oboe yet.
- WAM plugins are experimental and some require external HTTPS modules; offline playback of built-in sounds is the priority.
- Uncompressed SF2 is supported; SF3 is not implemented.
- Local sample/project persistence is via IndexedDB and recovery snapshots; it survives app restart but not uninstall, clear storage, or certain Android storage resets.
- Microphone, WebView audio latency and the Android file chooser need actual-device validation. The manifest declares audio permissions.
- This ZIP is source and a build workflow, **not a compiled APK**. Android SDK and Capacitor dependencies are needed to compile it.

Grimsly is for making music with friends, not selling software.


## Grimsly Beta 2.1: GRIM BASS
- Touch: double-tap an existing piano-roll note to delete without tool switching.
- GRIM BASS is an original built-in Web Audio instrument, not a desktop VST; sample oscillator, multi-oscillator synthesis, FM grit, waveshapers, resonant filter, clean sub, and piano-roll/FX shortcuts.
- Imported bass audio maps to any pitch from the MIDI root note; store in the existing Sample Vault.
- Beta Android app ID is separate (`com.grimsly.pocketstudio.beta`) to allow testing alongside the original, before stable signing is configured.
