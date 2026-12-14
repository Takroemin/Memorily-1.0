# Woentify

**Woentify** is a Dutch-language family memoir studio, private family podcast, illustrated timeline, and digital memory book app—available as a web app, installable Progressive Web App (PWA), and Android APK.

Preserve anyone's life stories in their own voice across **98 guided life questions**, complete with pause-and-resume voice recording, family photos, AI speech-to-text transcripts, and one-click exports to PDF book, MP3/MP4 audiobook, and ZIP archive.

---

## Features & Functionality

### 1. Guided Onboarding & 30-Second Dutch Intro Video
- **Personal Profile Setup:** Enter name and birth date on the start screen to personalize the memory book title and timeline.
- **30s Introduction Video (`public/intro-nl.mp4`):** Built directly into the main dashboard and accessible from the welcome screen, featuring Dutch narration and clickable chapter timestamps (`00:00`–`00:30`) to jump straight to any section of the app.

### 2. 98 Life Questions in 5 Chapters
Curated prompts with gentle follow-up hints organized into five chapters:
1. **Vroege Jeugd & Familiewortels** — Early childhood, family roots, traditions
2. **Schooltijd & Tienerjaren** — School days, friendships, music, teen adventures
3. **Volwassenheid, Liefde & Carrière** — Independence, love, friendships, work, travel
4. **Thuis, Naasten & Dierbare Momenten** — Home, loved ones, traditions, holidays, proud moments
5. **Reflecties, Favorieten & Wijsheid** — Life lessons, core values, wishes for the future

Filter questions by status (all, answered, unanswered, or resumed drafts), search by keyword, or record directly from any chapter card.

### 3. Voice Recording Studio with Pause & Resume
- **Live Waveform & Timer:** Visual microphone feedback while recording with editable story titles and personal notes.
- **Cross-Session Pause & Resume:** Pause mid-story, navigate away, or close the app—your recorded audio segments, elapsed time, and notes are automatically saved in IndexedDB so you can pick up right where you left off later. Multi-segment recordings are stitched seamlessly into MP3 on completion.
- **Standalone Recording (`Opnamebibliotheek`):** Search, filter (all, favorites, transcribed), favorite, edit, or delete saved recordings.

### 4. Automatic Transcription & Transcript Editor
- **Speech-to-Text (`/api/transcribe`):** Converts Dutch voice recordings into formatted, punctuated paragraphs using Gemini transcription (`gemini-3.5-transcribe`), triggered automatically after saving or on demand.
- **Transcript Viewer (`Transcripties`):** Read, edit, and search across every written answer.

### 5. Private Family Podcast Player
- **Sequential & Shuffle Modes:** Play answers chronologically by chapter (*Familiepodcast*) or shuffled (*Herinneringenradio*).
- **Playback Controls:** Variable playback speed, seek scrubbing, automatic playback cursor resume, persistent mini-player bar, and Android lock-screen media controls via the Media Session API.

### 6. Photo Gallery & Chronological Timeline (`Levenslijn`)
- **Photo Archive (`Foto's`):** Upload family photos tagged by year, caption, and life question, stored locally in IndexedDB and synced when signed in.
- **Interactive Timeline (`Levenslijn`):** Add milestones by year and link each milestone to a specific voice recording and photo.

### 7. Export Center (`Boek exporteren`)
- **PDF Memory Book:** Generates an A4 memory book (`.pdf`) containing the cover, dedication, timeline, questions, transcripts, and photos (`jsPDF`).
- **MP3 Audiobook:** Compiles selected chapters or the entire archive into a single stitched MP3 file directly in the browser (`@breezystack/lamejs`).
- **MP4 Video Audiobook (`/api/export-mp4`):** Combines the stitched audio and personalized cover artwork into an H.264/AAC MP4 video via `ffmpeg`.
- **Full Family Archive (`.zip`):** Bundles all recordings, photos, and metadata into `WoentifyArchief.zip` (`JSZip`) for backup to Google Drive, OneDrive, or external storage, with native Share Sheet, WhatsApp, and email shortcuts.

### 8. Offline-First Persistence, Cloud Sync & Accident-Proof Reset
- **Offline Storage:** Recordings, photos, and paused drafts are stored locally on the device in IndexedDB and `localStorage`, so recording, playback, photos, and exports work even without internet access.
- **Optional Firebase Cloud Sync:** Sign in with Google to sync archive metadata, transcripts, and milestones to Cloud Firestore, enforced by owner-only `firestore.rules`.
- **Accident-Proof Restart:** Resetting back to the start screen requires a two-step confirmation dialog (`RestartConfirmModal`) warning that all recordings and photos will be permanently erased before wiping local and cloud records.

### 9. Installable PWA & Android APK
- **Progressive Web App:** Offline service worker caching (`vite-plugin-pwa`) and install prompts for mobile and desktop browsers.
- **Hardened Android APK (Capacitor 7):** Configured under `android/` (`com.woen.memoirly`) with HTTPS WebView loading, `allowBackup="false"`, `usesCleartextTraffic="false"`, `webContentsDebuggingEnabled: false`, and runtime microphone permission handling.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons, Motion
- **Audio, PDF & Archive Export:** Web Audio / `MediaRecorder`, `@breezystack/lamejs`, `jsPDF`, `JSZip`, `mp4-muxer`
- **Backend (`server.ts`):** Node.js, Express, `@google/genai` (`gemini-3.5-transcribe`), `ffmpeg` (MP4 encoding)
- **Database & Auth:** IndexedDB (local blobs & drafts), Firebase Auth & Cloud Firestore
- **Mobile Packaging:** `@capacitor/core`, `@capacitor/cli`, `@capacitor/android` (v7), `vite-plugin-pwa`

---

## Project Structure

```text
├── .github/workflows/
│   └── build-android-apk.yml   # GitHub Actions workflow to build & sign the Android APK
├── android/                    # Capacitor Android native project (com.woen.memoirly)
├── public/
│   ├── assets/aistudio/image_e795d53c_cd0f21d4.jpg  # Woentify app logo
│   ├── intro-nl.mp4            # 30-second Dutch introduction video
│   └── pwa-*.png               # App & adaptive launcher icons
├── src/
│   ├── components/             # Views (Welcome, Home, IntroVideo, Questions, Studio, Podcast, Legacy)
│   ├── context/                # ArchiveContext (local + Firestore sync) & PlayerContext
│   ├── data/                   # 5 chapters & 98 curated Dutch life questions
│   ├── hooks/                  # PWA install & online status hooks
│   ├── lib/                    # IndexedDB store, Firebase init, PDF/ZIP/MP3/MP4 exporters
│   ├── App.tsx                 # Main responsive shell (desktop sidebar + mobile bottom bar)
│   └── types.ts                # Shared TypeScript interfaces
├── capacitor.config.json       # Capacitor configuration
├── firestore.rules             # Owner-only Firestore security rules
├── server.ts                   # Express server + Vite dev middleware + /api/transcribe & /api/export-mp4
└── vite.config.ts              # Vite + Tailwind + PWA configuration
```

---

## Running Locally

### Prerequisites
- Node.js 22+ or Bun 1.4+
- `ffmpeg` installed on the server host (required for `/api/export-mp4`)

### Environment Variables
Copy `.env.example` or set the following variables:

| Variable | Required | Description |
|---|---|---|
| `GEMINI_API_KEY` | For transcription | Server-side Gemini API key used by `/api/transcribe` (never bundled client-side). |
| `APP_URL` | Optional | Public URL of the hosted web server. |
| `VITE_API_BASE_URL` | Optional (APK) | Hosted backend URL (no trailing slash) so standalone Android APKs can reach `/api/transcribe` and `/api/export-mp4`. |

### Commands

```bash
# Install dependencies
bun install

# Start development server (Express + Vite on port 3000)
npm run dev

# Build production web bundle
npm run build

# Start production server
npm start

# Sync web build into the Android Capacitor project
npm run android:sync
```

---

## Building the Android APK with GitHub Actions

This repository includes `.github/workflows/build-android-apk.yml` (**Build Signed Android APK**), which runs automatically on pushes to `main` or manually via **Actions → Build Signed Android APK → Run workflow**.

1. *(Optional)* In **Settings → Secrets and variables → Actions → Variables**, set `VITE_API_BASE_URL` to your deployed server URL if you want server transcription and MP4 export inside the APK.
2. *(Optional)* In **Settings → Secrets and variables → Actions → Secrets**, add your release keystore (`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`) so future APK builds can update over previous installs. If omitted, the workflow generates a per-build signing keystore automatically.
3. Once the workflow finishes, download **`Woentify.apk`** from the **`Woentify.apk`** build artifact and install it on your Android device.
