# AA Learning v1.0.0

A private, playful English and math learning app for two children, initially ages 2 and 5. Built with React Native, Expo and TypeScript. The same source runs on Android and in a responsive local web preview.

The first browser release is ready for family testing; physical Android validation remains pending. See [release scope and remaining work](docs/RELEASE_V1.md), [changes](CHANGELOG.md) and [deployment](docs/DEPLOYMENT.md).

## Run locally on Windows

Use Node.js 24.x and npm. Dependencies are already installed in this checkout.

```powershell
Set-Location 'D:\Maninder\ManiWealthEngine\GPT\Projects\AALearning\AALearningApp'
npm run web
```

Open **http://127.0.0.1:8081**. To restore dependencies in a fresh checkout, run `npm ci` first. The project `.npmrc` keeps npm's cache under `.cache/npm`.

```powershell
npm start          # Expo development server
npm run phone      # Expo Go on a phone over the same Wi-Fi; port 8082
npm run android    # Start with an already configured Android device/emulator
npm run typecheck
npm test
npm run guardrails
npm run build:web  # Static output in dist/web/
npm run release:check # Validate production files after the web build
npm run build:android # JavaScript/assets export, not an installable APK
```

`npm run android` does not install or configure Android Studio, an SDK, an emulator or device tooling. Those must be available already; installing them outside this project is outside the current directory authorization. Expo Go/development-client compatibility must be checked against the installed SDK before device testing. Windows cannot build iOS locally.

### First test on a physical Android phone

Install Expo Go for SDK 58 from the official Google Play listing, connect the phone and development computer to the same Wi-Fi, then run `npm run phone`. Scan the displayed QR code inside Expo Go. Keep the computer and development server running during this test. The phone command uses port 8082 separately from the web preview on port 8081. If the port is already occupied by AA Learning, reuse that running preview rather than launching another copy. A Wi-Fi address may change after reconnecting, so use the current server's QR/link.

Start with guide selection, reference audio, counting and separate child progress. Set up a parent PIN, allow recording for one profile, and then verify device microphone consent, recording, replay and deletion. Expo Go tests do not establish airplane-mode cold-start behavior; that check follows with an installed standalone build. The reported first device runs Android 17 / One UI 9.0; its model and actual runtime results are not yet confirmed.

The [Android review checklist](docs/ANDROID_TEST_CHECKLIST.md) has the current review-session QR/link, a short first pass and the full device checks. Michael is the selected male voice and Heart is the selected female voice.

## What works in this framework

- Two starter profiles, with a parent area to add/edit nicknames, ages and avatars for up to six learners. Guide choices, progress and recording permissions stay separate. Parents can delete a learner and their local data, including recordings, or delete all learners and start fresh.
- Optional parent-planned family moments after 1, 3 or 5 different new sessions. My Garden shows gentle progress; the parent marks the experience enjoyed. No streaks or deadlines.
- Responsive dashboard, English, counting, scripted story, progress garden and a recap using previously explored content.
- Three age paths (2–3, 4–6, 7–9) and 36 activities including 30 new lessons. English includes 28 words and 8 phrases, phonics, nouns/verbs/adjectives, silent letters, grammar, word use and tap-to-build sentences. Individual listening/recording practice remains available.
- Twelve math activities cover counting, shapes, repeating/growing patterns, comparisons, addition and subtraction. Five stories contain 17 pages and comprehension questions. Weekly recaps draw only from explored targets; word distractors are also restricted to practiced words.
- Parents can choose/order five lesson priorities, review a seven-day session summary and keep/delete up to 50 local feedback notes per learner. Plans and notes are deleted with their profile.
- Bundled US English audio. Record/replay becomes available only after parent consent for that child and operating-system microphone permission. Recordings are limited to 15 seconds.
- Male/female US English narration now uses 556 Kokoro clips generated locally without an account. Voice follows the selected guide; model weights remain on the development computer. See `docs/LOCAL_VOICES.md` for limitations and regeneration, and `docs/NARRATION_PLAN.md` for the researched alternatives. The user accepted the overall voice quality; individual-word pronunciation and Android device checks continue.
- PIN-protected parent area, per-child recording controls, local recording replay/deletion, progress reset and reduced motion.
- SQLite on Android/iOS; IndexedDB for browser progress and audio blobs. Native recordings use the app's private documents directory.
- ImageGen artwork for Pip, Sunny the Labrador, a princess, Doraemon and a K-pop guide; guide choice is saved per profile. Chase artwork is complete. Guides react to listening, thinking and discoveries; decorative motion respects system and app preferences. Custom SVG subject illustrations, four local Nunito font weights and gentle animation complete the visual system.

## Privacy and offline behavior

The framework has no backend connection, analytics, ads or cloud AI. It needs no Supabase credentials. Nothing uploads a child's recordings. The optional Supabase family-account/sync milestone is deferred.

Reference audio, fonts, content and artwork are packaged with the app. A native installed build is intended to work without internet; this must still be verified on a real Android device. Expo's development server needs a connection between the device and the development computer. The web preview currently has no service-worker installation/offline cold-start guarantee. Browser clearing/private browsing can remove local progress and recordings.

The parent PIN is a local child gate stored as a salted digest, with a repeated-attempt delay. It is not strong protection against a device owner and has no account recovery. Parents choose their own PIN on first use. Profile editing/deletion and family moments are behind this gate; cloud accounts remain deferred. Use a nickname rather than a full name or birthday. Existing version-one and version-two data upgrade to schema three locally without resetting progress.

The user deferred physical-device testing on 4 November 2026. Feature development and review continue at http://127.0.0.1:8081/; native microphone and standalone offline checks remain a later release checkpoint.

## Curriculum authoring

Lesson content is authored in src/data/curriculum.ts. Run npm run curriculum:sync to update scripts/narration-scripts.json from that content and the preserved legacy scripts, then npm run voices:local -- --generate. Generation reuses verified unchanged clips and activates both complete banks together. After adding a pack, restart the web preview with npm run web -- --clear so Metro rescans all new asset folders. See docs/FEATURE_ROADMAP.md for this completed expansion.

## Project layout

- `app/`: Expo Router entry and providers.
- `src/screens/`: dashboard, activities, guide selection and parent controls.
- `src/data/`: lesson content and state model.
- `src/services/`: platform-specific storage, recording files and audio playback.
- `src/state/`: persistence and state provider.
- `assets/`: packaged images and reference speech.
- `docs/`: original requirements, build guide, implementation plan and verification notes.
- `scripts/`: project-local runtime environment, path checks and reproducible audio generation.

The runner redirects Expo, Metro, npm and temporary caches into `.cache/`. `AGENTS.md` records the directory rules. Scripts and written rules do not replace operating-system permissions. The user authorized the v1 GitHub/Vercel release on 4 November 2026. Publishing status and setup are documented in docs/DEPLOYMENT.md; preparation is not deployment. No live Supabase changes are included.

## Acceptance checklist for Android

- [ ] Both profiles retain independent progress and guide choices after a cold restart.
- [ ] Packaged audio and all core activities work in airplane mode after installation.
- [ ] A child without parent consent cannot trigger a microphone permission request.
- [ ] Microphone denial leaves listening and tap activities usable.
- [ ] Record, stop, replay, restart, replay again and delete work for each child.
- [ ] Recording stops at 15 seconds and when the app backgrounds; audio mode returns to playback.
- [ ] Wrong PIN attempts are delayed; parent access closes on background/timeout.
- [ ] Screen sizes, safe areas, system font scaling and reduced motion are checked on-device.

See `docs/VERIFICATION.md` for checks actually completed. Browser checks do not establish native recording or offline behavior.
