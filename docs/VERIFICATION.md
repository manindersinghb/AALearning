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

## Hosted v1 check — 4 November 2026

https://aalearning.vercel.app/ returns HTTP 200 from Vercel. GitHub reports successful Vercel deployment for source commit bb34fbbf31f3eeaf156c5d3af7baa70111f6eb7a, which is tagged v1.0.0. GitHub verification run 41876435546 passed on Linux, including install, guardrails, TypeScript, all 58 tests, web export and release-output checks.

A fresh browser profile showed the three age paths. Color friends usage narration entered the listening state; all three vocabulary steps completed, the activity saved and its one-discovery count survived a full refresh. Both hosted Michael and Heart apple references match the local release files by SHA-256. The browser recorded no warnings/errors during the review. This is technical playback/availability evidence, not a new pronunciation evaluation. No microphone or parent-PIN testing was performed. Screenshots remain local and ignored by Git.


## Interactive picnic story browser iteration - 20 November 2026

TypeScript, guardrails and all 62 tests across 13 suites pass. Four story behavior tests cover hints without advancement, separate guide narration, spoken-choice previews, rehearsal, completion, muted operation and stopping audio on close/back.

Browser review completed Chase's three scenes, including incorrect-answer hints, a spoken-choice preview, the polite-request rehearsal and the ending. Doraemon's introduction, first question, hint and replay also entered playback. The 390 x 844 phone viewport had a document width of 390 pixels and reachable story controls. The final checked browser session reported no warnings or errors. Screenshots: docs/previews/mia-story-browser.jpg and docs/previews/mia-story-phone.jpg (local and ignored).

The production web export and release-output check pass: 750 files, 715 WAV assets, 178.99 MiB and zero model weights. All 26 active story clips match their manifests and are present in the export by SHA-256. Audio integrity and local developer transcription checks pass, allowing one natural contraction in Chase's script. Family listening and physical Android validation remain pending. This iteration is available in the local preview; it has not been published.


## Reading levels and recorded grammar teacher - 7 December 2026

Existing synthetic-learner browser evidence confirms failed checks, exact 4/5 retries, all three level passes, reload persistence, a second older learner and toddler exclusion. New behavior tests cover explanation timing, clean retry, duplicate prevention and separate parent summaries. One Level 3 rewrite prompt now explicitly requires naming the carrier and the object.

Level 1 practice now shares the sentence and word positions in teacherLesson.json with four recorded teacher cues per guide. All 1,934 guide-bank MP3s passed full integrity/decoding and web-export SHA-256 checks; existing 1,910 entries are unchanged. New teacher assets total 601,560 bytes. TypeScript, 86 tests / 18 suites, guardrails and web release-output checks passed. The final wording-only fix also passed six focused teacher tests.

Browser checks used generic Big Explorer data on localhost. Verified Chase's three explanations, whole-sentence audio, pause/resume, replay, reset, muted reading and transition into the unanswered check. Princess Luna also played and paused the new sentence/explanation clips. Final desktop and 390 x 844 layouts show the pointer on the intended word, readable explanations and reachable scrollable controls; phone document width equals 390 pixels. Final console review showed no warnings or errors. Screenshots remain local under docs/previews/grammar-teacher-desktop.jpg and grammar-teacher-phone.jpg. No PIN or microphone permissions were changed.

Expo's development bundle caused repeated browser timeouts during QA. A project-runner static preview now serves only the verified dist/web export on loopback. Syntax and 21 HTTP checks cover HTML/HEAD, asset MIME, audio byte ranges, invalid requests and traversal rejection. Run npm run preview:web -- --port 8081 to keep the established review address. npm run web still starts Expo development mode.

Final web output: 2,705 files, 1,934 MP3s, 736 legacy WAVs, 244.81 MiB and no model weights. This is a web export size, not an Android install measurement. Family listening to the new lines, native offline/recording/backup behavior and release approval remain open. These local changes have not been pushed or deployed.

The focused teacher module/audio/preview checkpoint is local main commit a5a0873c4c9ad5306b346addbb345d3c66bdf599. Story and mastery integration drafts remain preserved separately in the working checkout; this checkpoint is not a new release.


## Level 2 narrated connections - 7 December 2026

Added a narrated Luna/book/rain practice with she, so and because targets. The first teacher now uses the same reusable renderer; Level 1 regression passes. Three standalone Level 2 tests and one actual mastery-entry test cover cue routing, word positions, child-controlled steps, pause/replay/reset, muted/static reading, no practice completion and withholding explanations until quiz scoring. TypeScript, all 125 tests and guardrails passed; after the test-file split, all 10 targeted teacher/integration tests passed. The directory-scoped preview helper passed syntax plus 44 parser/allowlist/default-server checks.

Full local audio decoding/hash verification passed for 1,958 MP3s, with 24 new clips and all prior 1,934 records unchanged. Clean separate web export: 2,729 files, 1,958 MP3s, 736 fallback WAVs, 245.49 MiB, zero weights. Every approved MP3 hash was present in that export.

Browser used fresh synthetic starter profiles on 127.0.0.1:8099. A deliberate 4/5 Level 1 result unlocked Level 2 normally. Story, she/so/because narration, pause/resume, reset, muted teaching and quiz entry passed. Practice did not unlock Level 3; refresh retained the Level 1 pass. The 390 x 844 viewport had a 390px document width and readable, scrollable controls; desktop review also passed. Browser console had no warnings/errors. Screenshots: docs/previews/level-two-teacher-desktop.jpg and level-two-teacher-phone.jpg. No parent PIN, microphone or real learner data was used. Family listening and native Android checks remain separate.

After browser acceptance, dist/web retained old bundles and received 27 new files plus an atomic index update. Stable output release checks passed: 2,734 files, 1,958 approved MP3s, 736 WAVs, 250.13 MiB including retained bundles, zero weights. The existing 8095 URL served the verified index and all three referenced scripts by SHA-256. Origins and browser storage were preserved. No public push/deployment or Android pilot activation occurred.

The focused Level 2 teacher checkpoint is local main commit 0c9b261b4f557e4a2cc31d5824db290bdd27b293. It preserves the separate mastery entry/integration drafts and unrelated Android changes. This is a local review milestone, not a public release.

## Why after retelling - 11 December 2026

Browser acceptance passed for the optional age 5+ Why question, reached after correctly checking all three retelling pictures. Wrong choice gives a story-specific hint; the dropped cup answer models because. Practice has no microphone, saved answer, score, unlock or additional completion. All 168 tests/30 suites, TypeScript and guardrails pass. Private QA on port 8143 covered explicit entry, preview without answering, retry/correct/repeated focus, pause/resume, return preserving order, undo/reset relocking, muted Princess practice, learner isolation/reload, toddler exclusion and 390px layout. Age 4/5 and six-guide routes have behavior coverage. No console warnings/errors.

Thirty new bundled MP3s add 503,640 bytes. Full decoding/hash checks verify 2,084 clips, preserving all 2,054 previous clips and original retelling scripts. Clean web export verifies 2,829 files/245.11 MiB, 2,084 MP3 and 710 retained WAV hashes, with no model weights. Stable 8095 received 33 new assets and the index last; served index and three script hashes match the isolated tested build. No real learner data was accessed. Evidence: .cache/why-dec11-browser-evidence.json, why-dec11-promotion.json and .cache/tts/why-dec11-audio-evidence.json; screenshots: docs/previews/why-dec11-desktop.jpg and why-dec11-phone.jpg. Publication confirmation belongs in DEPLOYMENT.md. Family listening, audible screen-reader, installed Android/offline/backup and transfer acceptance remain open.

## Optional recording privacy and authored content - 11 December 2026

Source review found that the old optional recording setup could survive foreground/consent changes while permission or preparation was pending. A shared controller now rechecks current ownership and eligibility at async boundaries, rejects stale saves, bounds capture to fifteen seconds and keeps touch practice usable after cancellation. Web capture owns its tracks directly, including late stream acquisition, unexpected endings and a bounded stop wait. Native preparation has a lease across component remounts and cleanup uses the existing Expo recorder. Unconfirmed microphone cleanup blocks further capture. Temporary output and stale playback URLs are discarded, and newer reference playback supersedes pending recording playback. Parent consent and explicit start remain required. No speech recognition, transcript, upload or accent score was added.

All 212 tests/34 suites, TypeScript and guardrails passed. This includes 36 driver/controller/discard checks with synthetic streams and deferred native fixtures, plus eight additional recording/replay UI cases. Private port 8153 browser QA used generic synthetic profiles only: blocked recording showed the parent-consent message while listening and touch completion stayed enabled; no real microphone permission or capture was used. At 390px, document width stayed 390px and Record/Continue targets were 54px high. The corrected shell question received keyboard focus, did not reveal its explanation before scoring, accepted Shell as part of a 5/5 result, retained the unlock on reload and excluded the younger profile. No console warnings/errors.

Independent authored-content review covered all three teachers, fifteen answer keys, linked practice and explanations. The shell prompt now describes putting a thing in the box, matching its passage; scoring and narration stay unchanged. Clean export verifies 2,829 files/245.12 MiB, 2,084 MP3 and 710 WAV hashes, with zero weights and no changed audio assets. Screenshots: docs/previews/privacy-dec11-consent.jpg and content-dec11-shell.jpg. Receipts: .cache/privacy-dec11-tests.log, privacy-dec11-typecheck.log and privacy-dec11-browser-evidence.json. Native preflight still reports missing configured SDK platform/JDK/wrapper; the speech module remains disabled and absent from Android autolinking. Actual microphone capture/replay/delete, family listening, audible screen-reader, installed Android/offline/backup and transfer checks remain open. Synthetic tests are not evidence of those device behaviors.

## Broader authored-content audit and younger usage references - 11 December 2026

Read-only source review covered 16 English curriculum lessons (seven word packs, nine question lessons, 27 questions including three ordering exercises), all 36 word/phrase cards and usage entries, ten math lessons/30 questions including twelve arithmetic items, five curriculum stories/18 scenes and the legacy seed story's four scenes. Original counting/matching, shape rendering and recap mappings were included. No math/story answer-key defect was found. One English age-parity defect was corrected: the younger screen hid grammar tips while its usage audio still read them.

The current catalog contains 31 expanded lessons plus six original activities: 37 activities, with 18 English, twelve math, six stories and one recap. There are 36 individual word/phrase cards and 22 catalog story scenes. The older 30-lesson/36-activity expansion summary is its historical November baseline; The Shadow Show accounts for the later addition. Guided picnic, mastery, retelling and Why practice are supplemental flows rather than extra catalog counts.

Ages two/three now receive 36 short example/context scripts; ages four through nine retain the existing full usage cues. All 294 previous general narration lines and 2,084 previous MP3 entries/files were preserved. The 216 new clips add 4,782,720 bytes; full decode/hash checks pass for 2,300 MP3s totaling 57,753,600 bytes, with six distinct hashes per new cue and the approved voices/speed intact. The canonical base usage entries were moved without text changes into usageBase.json. The legacy fallback's partial type now reflects its actual coverage; all 330 general scripts are present in every active guide bank. Missing younger audio reports unavailable instead of selecting an older grammar reference, and English practice displays narration errors with touch controls still usable.

TypeScript, all 221 tests/34 suites and guardrails passed. Tests cover every card's shorter text, the age-three/four boundary, older routes, hidden/visible tips, unavailable narration and existing mute/replay/recording guards. Clean export verifies 3,045 files/249.73 MiB, 2,300 MP3 and 710 WAV hashes with zero weights. Private port 8163 browser observations proved younger Pip Apple and Princess Duck used the exact new cue files, while older Pip Apple/Duck used the unchanged full files. All five observed MP3 resource URLs, including a repeat after reload, matched the expected manifest entry and hash. Keyboard replay, visible-tip parity, mute/touch fallback, guide persistence and age/profile isolation passed; listening alone earned no completion. The 390px viewport had 390px document width and a 259x54px usage target, with no console warnings/errors. Stable 8095 received 219 new files and the index last, with served index and three script hashes matching the tested build. Screenshots: docs/previews/age-usage-dec11-younger.jpg and age-usage-dec11-older.jpg; receipts: .cache/age-usage-dec11-* and .cache/tts/age-usage-dec11-audio-evidence.json. Hosted publication was confirmed for source 6584c10; see DEPLOYMENT.md. Family pronunciation/listening, actual microphone capture/replay/delete, audible screen-reader, native compilation and installed Android/offline/backup/transfer remain open. Native prerequisite setup is prepared in ANDROID_TEST_CHECKLIST.md; SDK terms were subsequently approved for checkout-local isolated compilation, and no native tools or licenses were installed/accepted during the review.

## Isolated Android bridge compilation - 11 December 2026

After the explicit tool/SDK-terms approval, the checkout-local adult QA workspace successfully compiled both the disabled bridge Kotlin and its Java cancellation guard. Actual versions, verified downloads, source/output hashes and repeat commands are recorded in ANDROID_COMPILE_EVIDENCE.md. Gradle9.4.1 on JDK17.0.21.1+2 resolved Kotlin2.2.10; SDK36r2/Build Tools36.0.0 and required NDK27.1.12297006 were used. Nineteen class hashes and the compiled false pilot constant were verified. Root app/config/native source hashes stayed unchanged and root autolinking excludes the bridge. Eight focused tooling checks and guardrails passed; CI now runs the Node checks.

The isolated SDK36 override is separate from the framework default SDK37 reported by the corrected preflight. No full family APK, packaged backup/DEX inspection, microphone/device use, recognition, family listening or audible screen-reader acceptance is inferred. Physical-device testing remains deferred. The browser source/assets remain the previously verified 6584c10 behavior; this iteration adds native tooling, inventory accuracy, CI checks and evidence only.
