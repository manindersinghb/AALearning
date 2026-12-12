# AA Learning implementation plan

The 29 October 2026 conversation supersedes the original Flutter/Kotlin suggestion and the older project path in the attached requirements. The active checkout is AALearningApp.

## Framework milestone

- Expo SDK 58, React Native, React, TypeScript and Expo Router; Android first with a shared local web preview.
- Warm cream, mint, blue, peach and lavender palette; bundled Nunito fonts; custom SVG subject art; original ImageGen star guide Pip; gentle Reanimated floating that respects reduced motion.
- Two starter profiles, with parent-managed nicknames, ages 2–9 and bunny/fox avatars; up to six independent local learners. Parents can delete any or all learners, including their progress, recording consent, family reward and recordings. An empty device invites a grown-up to add a learner.
- Dashboard, English, Math, Stories and My Garden. Optional family moments let a parent choose an experience after 1, 3 or 5 different completed sessions. Only sessions after the plan starts count; repeated sessions and per-word bookkeeping do not inflate the goal. No deadline, streak, purchase or public ranking.
- English: 28 words and 8 phrases, themed packs, phonics, nouns/verbs/adjectives, silent letters, articles/grammar, practical word choices and interactive sentence building. All new authored prompts use bundled Michael/Heart narration; optional parent-approved recording remains limited to 15 seconds.
- Twelve math activities: counting/number matching, shape recognition and properties, repeating/growing patterns, comparisons, addition/subtraction within five and within twenty. Visual counters, precise vector shapes and gentle retries support the short sessions.
- Five narrated stories with 17 pages and comprehension questions. Varied weekly recaps and revision suggestions use the learner’s explored content. A retry can suggest revisiting an activity; no ability or speech score is invented.
- SQLite for native progress and settings; IndexedDB for web state and recorded blobs. Native recordings are copied into the app's documents directory.
- Parent gate: parent-selected PIN stored as a salted hash, repeated-attempt delay, foreground-only access and two-minute inactivity timeout. This is a local child deterrent, not strong authentication against a device owner.
- Parent controls for recording consent per child, recordings, progress reset, sound and animation. No upload, cloud account, pronunciation scoring, ads or public browsing.

## Following milestones

1. The six-priority browser expansion is implemented; see FEATURE_ROADMAP.md. Continue family content/listening review and any requested refinements. Three distinct age paths now have their own lesson sets; this is a first expanded collection, not an exhaustive school curriculum.
2. Physical Android review is deferred by the user. Before native release, validate recording, permission denial, offline cold start, audio output and screen sizes. Browser checks do not establish native compatibility.
3. Add optional Supabase Auth/Postgres family sync with row-level security, explicit parent opt-in and a documented data lifecycle. The local framework must continue working without credentials. Recordings remain local.
4. The user authorized v1.0.0, GitHub main and Vercel deployment on 4 November 2026. Target repository: https://github.com/manindersinghb/AALearning.git. Prepare and verify the release, push without rewriting history, and deploy to the confirmed Vercel destination. Do not register a hosted Site or change live Supabase. See DEPLOYMENT.md and RELEASE_V1.md.

## Verification

- TypeScript and static web export.
- Behavior checks for independent profiles, progress persistence, duplicate completion events, invalid stored state, parent PIN and consent gating.
- Browser inspection at desktop and phone widths; real activity completion, refresh persistence, profile switch, story, recap and recording permission handling.
- Boundary traversal checks and inspection of project-managed paths. The active OS sandbox remains the actual permission boundary.

## Asset provenance

- `assets/images/pip-star.png`: original artwork generated with the built-in ImageGen tool. Full brief in `assets/images/pip-star.prompt.txt`.
- `assets/audio/*.wav`: generated locally with the installed Microsoft Zira Desktop English (United States) voice; source text and reproducible generation are in `scripts/generate-audio.ps1`. These are synthetic listening references, not human recordings or speech recognition.
- Fonts are bundled via `@expo-google-fonts/nunito`; package includes licensing information.
- Coordinated character work adds Sunny the Labrador, a princess, Doraemon and a K-pop guide, with individual prompt files next to their assets. Chase artwork was initially pending and is now completed in assets/images/guide-chase.png; its exact built-in ImageGen prompt is saved beside it. The original prototype used one neutral General American English narrator; no character voice imitation is used.
- The coordinated character chat added fifteen locally generated US English usage clips. There are 53 packaged WAV clips in total.
- Later voice feedback supersedes the single-narrator decision. The user selected free local generation with Michael (`am_michael`) for male guides and Heart (`af_heart`) for female guides after comparing samples. Kokoro supplies 556 male/female US English reference clips, generated on the development computer at speed `0.82`. No model weights or speech credentials are included in the app. The optional hosted ElevenLabs workflow remains available. See `NARRATION_PLAN.md` and `LOCAL_VOICES.md` for validation. Continue individual-word pronunciation and Android checks using `ANDROID_TEST_CHECKLIST.md`.


## Six-priority expansion

Thirty new authored lessons are added to the original six activities. Parent lesson plans, seven-day summaries and local feedback notes are implemented; profile deletion includes the new data. State version 3 and provider normalization preserve older saved/in-memory profiles. Source, assets and processing remain local. All six completion criteria and their verification are recorded in FEATURE_ROADMAP.md and VERIFICATION.md.

## Picture-based retelling - 10 December 2026

The accepted next browser feature extends A picnic with Mia with an optional First/Next/Last picture sequence for ages five and up. Learners choose three scenes in story order, explicitly check their choices, hear a named hint and can undo/reset. All six guides can open the picnic story and have eleven new retelling cues. This is scripted practice with no microphone, speech interpretation, score, mastery unlock or additional completion event. It reuses the story scene artwork and keeps each learner's draft in memory only. Family listening, audible screen-reader review and Android acceptance remain separate; see DELIVERY_PLAYBOOK.md for current verification/publication evidence.

## Why after retelling - 11 December 2026

The user approved one optional reasoning question after a successful picture retelling, within the same age-five gate. Learners explain why we helped Mia pick up her cup, choosing the dropped cup rather than the earlier ball event. A named hint supports retry, and a correct answer models because as a reason word. Five additional cues per guide use the existing six approved voices. Preview, replay, retry and return keep practice local with no extra story session, score, unlock, microphone or persistent state. Preserve the completed retelling on return; editing it requires another successful check before the Why question is available again. Browser and hosted release evidence belongs in the playbook; family listening, audible screen-reader and real Android checks remain separate.

## Recording cancellation and content acceptance - 11 December 2026

The remaining read-along review covers three teachers, fifteen mastery answer keys, linked practice and explanations. Level 1's shell question now refers to the stated action of putting a thing in the box; its answer and scoring remain unchanged. Listening quality and audible accessibility still require human evidence.

Optional voice practice must remain an explicit, parent-approved action. A shared attempt controller owns pending setup, recording and saving; leaving the foreground, changing learner/word, losing consent/storage, canceling or closing invalidates the attempt. Web capture owns microphone tracks directly so even a stream returned after cancellation is stopped before capture starts. Cancel keeps acquisition locked until cleanup settles while allowing touch practice immediately. Stale temporary/saved outputs and delayed playback URLs are discarded. Capture stays bounded to fifteen seconds, with no recognition or pronunciation score. Native speech remains disabled; real microphone and device acceptance are separate from synthetic lifecycle tests and no-consent browser checks.

## Age-appropriate usage references - 11 December 2026

The broader curriculum audit found that the usage screen hides grammar tips below age four, but its listening button still read the full older explanation. Ages two and three now select an authored example/context cue for each of the 36 word/phrase cards. Ages four through nine keep their existing full usage cues. Base usage text is shared through usageBase.json and expanded examples remain in the curriculum source, so the sync script can generate the shorter spoken text from the same visible fields. Each new cue ships in all six approved voices; existing clips and delivery settings stay intact. The shared legacy audio bank is typed as a partial fallback because the new shorter cues belong to the active six-guide bank. Missing narration is surfaced visibly while touch practice remains available. No microphone, recognition or scoring is involved in playing a usage reference.
