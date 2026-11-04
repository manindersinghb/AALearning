# Framework verification — 29 October 2026

## Six-priority expansion — 4 November 2026

- All six criteria in FEATURE_ROADMAP.md are implemented: three age paths, 30 added lessons, expanded English and math, five stories and varied revision, parent plans/summaries/notes, and complete Chase artwork with reactive guides.
- TypeScript and all 58 tests across 12 suites pass. Static web and Android Hermes/assets exports pass. Android output remains an export, not an APK or device verification.
- Active narration is kokoro-334d8d91cff9ea14: 556 files, 24 kHz mono PCM-16, 3117.02 seconds, 142.71 MiB. All hashes, non-silence/clipping checks and male/female distinctness checks pass. Voices remain Michael/Heart at speed 0.82. Individual listening/pronunciation review remains.
- Tests verify age/content coverage, arithmetic answers, narration-text coverage, sentence ordering/retries, full story and mixed-recap completion, revised answer/picture alignment, profile isolation, plan ordering/launch, note privacy/deletion, weekly summary boundaries and version 1/2 migration into schema 3. The provider also normalizes older in-memory snapshots before new fields reach consumers, covering the observed Fast Refresh schema mismatch.
- Browser checks used the separate localhost origin with generic QA profiles. Completed Color friends and a shape lesson (including a wrong-answer retry); progress survived reload. Rendered a new story page, played narration and observed the guide’s listening reaction. Inspected desktop and 390-pixel layouts; document width equaled 390. Fixed the native-only SVG accessible prop warning on web.
- Refreshed Metro after the new pack to resolve stale file-map errors. A fresh user-origin preview loads the expanded paths and saved guide/profile choices with no console errors/warnings in that checked tab. The old cached preview context was replaced with a fresh review URL. No parent PIN was created or changed, and no real child data was deleted. Authenticated parent flows received component coverage.
- Screenshot: previews/expanded-curriculum-browser.png. Chase source/provenance: assets/images/guide-chase.png and its neighboring prompt file. Native APIs/storage boundaries remain mocked in tests; physical Android review is deferred.

## Browser feature iteration — 4 November 2026

The user deferred physical-device testing and requested continued feature development in the browser. Added parent-managed profiles and optional family moments.

- TypeScript passes; all 37 tests pass across nine suites. Web and Android Hermes/assets exports pass with the new source. The Android export remains a JavaScript/assets export, not an APK or real-device test.
- Parent forms can add/edit a nickname, age 2–9 and avatar, with at most six learners. Deletion requires confirmation, removes the selected learner's progress/consent/reward/recording metadata, and supports an empty device followed by creating a new learner.
- Saved data upgrades from version one to version two without resetting guides, progress, recordings or parent settings. Tests cover migration, invalid inputs, independent profiles, last-profile deletion, reward isolation and save failures.
- Family moments count distinct completed activities after the plan starts. Historical sessions, repeated activities, per-word bookkeeping and other learners' sessions do not inflate the goal. Parents can mark a ready moment enjoyed.
- Web saves delete removed recording blobs and update state in one IndexedDB transaction. Native saves persist file-cleanup work before deleting files and retry failed cleanup on later saves/reopen. Cleanup tests use mocked IndexedDB, SQLite and filesystem boundaries; native runtime remains unverified.
- Browser inspection verified profile selection, the parent gate and the 390-pixel layout with document width also 390 pixels. No parent PIN was created or changed during this browser check. New authenticated parent forms were exercised in component tests; manual review with the parent's own PIN remains available in the preview.

## Earlier voice checkpoint — 4 November 2026

- TypeScript passes; all 22 tests pass across five suites.
- The active Michael/Heart pack remains `kokoro-84754b6f3aa021c5`. All 106 audio files pass hashes, mono 24 kHz PCM-16 format, non-silence and clipping checks; all male/female pairs differ.
- Restarted the local web preview on port 8081 and verified HTTP 200 and the AA Learning page title.
- Restarted the Expo Go phone preview on port 8082. Verified its Android manifest through Wi-Fi at `192.168.1.7:8082`; it reports SDK 58. Added a session QR and short review sequence to `ANDROID_TEST_CHECKLIST.md`.
- No Android SDK or platform tools were found on PATH, in the configured SDK environment variables, or in the default Windows/project SDK locations. A standalone APK has not been produced. This is a build-toolchain prerequisite; Expo Go device review can proceed first.
- The physical Samsung checks below remain pending. The earlier web/Android export results and browser interaction checks are the 29 October results, not fresh on-device verification.

## Completed

| Check | Result |
| --- | --- |
| `npm run typecheck` | Pass |
| `npm test -- --watch=false` | 58 tests pass across 12 suites |
| `npm run guardrails` | Project paths verified; parent traversal rejected |
| `npm run build:web` | Pass; static export in `dist/` |
| `npm run build:android` | Pass; Hermes JavaScript and packaged assets in `dist/android/` |
| Local preview | HTTP 200 at `http://127.0.0.1:8081` during QA |

The Android export is not an APK and does not establish on-device runtime behavior.

## Behavior tests

- Independent child progress, refresh serialization, duplicate-completion protection and per-child reset.
- Guide choice persistence, profile isolation and backward compatibility with older saved profiles.
- Initial read errors do not overwrite existing data with defaults.
- A failed save can be retried without replacing the current session with older disk data.
- No microphone permission request before parent consent; operating-system permission denial leaves listening/repetition available.
- Recording is disabled when local persistence is unavailable.
- Wrong PIN attempts impose a delay; a valid test PIN reveals per-child consent controls without requesting the microphone.

Audio devices and cryptography are mocked in the component tests. These checks establish control flow, not real microphone capture or acoustic quality.

## Browser inspection

Used the in-app browser against the local Expo server. Checked a desktop viewport of 1280 × 720 and a phone viewport of 390 × 844.

- Selected Sunny and verified the guide in the dashboard, activity header and completion feedback.
- Completed the younger English session. Verified saved progress and the guide survived a page refresh.
- Switched to the other profile and verified a separate Pip selection and empty progress.
- Tried recording without parent consent and observed the parent-permission explanation, without a microphone prompt.
- Completed counting 1–3, including tap-to-count and encouraging feedback for an incorrect answer.
- Completed all four story pages and the recap using the explored word, number and story content.
- Opened parent setup and verified the grown-up gate. No real parent PIN was created during browser QA.
- Checked the mobile header, hero, mascot and navigation; corrected the hero's narrow text column. Document width equaled the 390-pixel viewport.
- Corrected SVG rotation and native-only accessibility props that caused React DOM warnings. Final reload produced no additional warnings of those kinds; earlier entries remain in the browser's retained console history.

Saved images in `docs/previews/`: `desktop-dashboard.jpg`, `desktop-learning.jpg`, `mobile-dashboard.jpg`, `english-complete.jpg`.

The preview browser's local database contains generic QA progress for Little Explorer and a Sunny selection. It contains no personal child information or recordings. Different origins, including `localhost` versus `127.0.0.1`, have separate browser storage.

## Local voice upgrade

The user's selected free Kokoro pack `kokoro-84754b6f3aa021c5` is active: 106 clips, with Michael (`am_michael`) for male guides and Heart (`af_heart`) for female guides, at speed `0.82`. The user chose these voices after comparing six samples. Both profiles use US English synthesis. Generation ran locally and took about 264 seconds on this computer; it made no speech-service requests. The generated audio totals 428.80 seconds and 19.63 MiB. All 53 female scripts retain the Heart voice selection. Model weights remain in `.cache/tts/` and no `.onnx` files appear in the exports.

All 106 clips passed file-hash, mono 24 kHz PCM-16 format, non-silence and clipping checks. Every male/female pair differs. TypeScript, all 22 tests, web export and Android Hermes export pass after activation. The preview browser reported no error/warning logs in the checked session. The user accepted the overall voice quality and approved continuing with Kokoro. Individual-word pronunciation and real Android runtime checks remain pending. Use ANDROID_TEST_CHECKLIST.md for the next device review.

## Pending on a real Android device

- Installable build and cold start in airplane mode.
- Actual microphone capture, denial, replay after restart and recording deletion.
- Fifteen-second recording limit, app background transitions and restored playback audio mode.
- Parent PIN persistence, lockout and inactivity behavior on-device.
- Audio quality, volume/headphones, font scaling, safe areas and reduced motion.

The web preview has no service worker; offline browser cold start is outside this framework's current guarantees. Supabase sync, GitHub connection and deployment are deferred.

## v1.0.0 browser release preparation — 4 November 2026

TypeScript, guardrails, 58 tests across 12 suites and the dedicated production web export pass. The release-output check reports 644 files, 609 WAV assets (556 current references plus 53 legacy fallbacks), 164.67 MiB and zero model weights. Web output is isolated in dist/web, separate from dist/android. Package, lockfile and Expo app versions match 1.0.0. GitHub/Vercel publication is recorded separately in DEPLOYMENT.md after confirmed success; no physical Android validation is implied.
