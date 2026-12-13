# Security Summary

**Reviewed Files**: 14
**Issues Resolved**: 0

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Open Ports & Local Server | `capacitor.config.json`, `android/app/src/main/java/com/woen/memoirly/MainActivity.java` | The Android APK runs only a local Capacitor WebView (`https://localhost`) inside the app sandbox and does not open any listening TCP/UDP ports on the phone. |
| WebView & Cleartext Traffic | `capacitor.config.json`, `android/app/src/main/AndroidManifest.xml` | Plaintext `http://` traffic (`usesCleartextTraffic="false"`), mixed content (`allowMixedContent="false"`), and remote USB/ADB WebView debugging (`webContentsDebuggingEnabled: false`) are all disabled. |
| Device Backup & App Exports | `android/app/src/main/AndroidManifest.xml` | Unencrypted Android backups are disabled (`allowBackup="false"`), `FileProvider` is private (`exported="false"`), and only the launcher `MainActivity` is exported. |
| Minimal Permissions | `android/app/src/main/AndroidManifest.xml` | Requests only `INTERNET`, `RECORD_AUDIO`, and `MODIFY_AUDIO_SETTINGS`, with runtime microphone permission checked in `MainActivity.java`. |
| API Keys & Secrets | `server.ts`, `src/context/ArchiveContext.tsx`, `src/lib/firebase.ts` | `GEMINI_API_KEY` stays exclusively on the server (`process.env`) and is never bundled into `dist/` or the Android APK. Only standard public Firebase Web config is included client-side. |
| Cloud Database Access | `firestore.rules` | Enforces default-deny across Firestore and restricts archive, recording, photo, and timeline reads/writes to verified signed-in owners (`ownerId == request.auth.uid`) with strict schema checks. |
| Safe Rendering & Media Processing | `src/`, `server.ts` | React text bindings are used without raw HTML injection or `eval()`, and server MP4 generation passes argument arrays via `execFile` into an isolated temporary directory that is deleted immediately after use. |
| Build Tool Dependencies | `bun.lock`, `package.json` | Advisories reported by `bun audit` apply only to CLI build dependencies (`tar`, `glob`, `minimatch` under `@capacitor/cli` and `vite-plugin-pwa`) used during compilation, which are not packaged into the Android APK runtime. |
