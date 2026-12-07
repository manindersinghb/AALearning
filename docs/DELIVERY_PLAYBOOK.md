# AA Learning delivery playbook

Last updated: 2026-12-07. Owner: Maninder. This is the working checklist for every human or agent iteration in this checkout.

## Current priority: reading and grammar mastery levels

The six-voice web preview passed its browser milestone. Keep family listening and Android offline checks separate. Resume the existing local draft with a synthetic learner: fail, retry, unlock, reload. Stay local and private unless Maninder separately authorizes a release.

## Iteration loop

1. Read this playbook, the repository AGENTS.md and the current diff. Check the latest user decisions. Treat an unexpected change as concurrent work and preserve it.
2. Pick the first unfinished task in the active milestone, define its acceptance checks, and mark it **in progress**. Do not start a later milestone just because it is easier.
3. Make the smallest complete change. Use the existing Expo/React Native app and project-local tooling. Do not touch real child data in QA. No public uploads, external child speech services, or publishing without separate approval.
4. Verify the actual entry point. Use TypeScript and automated behavior tests; for visible changes, run the relevant browser interaction against a private localhost preview with test profiles. For Android-only behavior, report it as unverified until checked on a real device. A passing build is not a device or listening test.
5. Update the checklist and evidence log before ending the run. Mark **verified** only when the acceptance checks pass; otherwise mark **in progress** or **blocked**, record the missing check and leave the next concrete action. Keep completed evidence; do not repeat it unless later edits affect it.
6. Compare what's implemented with the whole checklist on each run and resume from the next unchecked item. Tell Maninder when a completed milestone is ready to try or when a decision or test genuinely needs him. If the PC is unavailable, prepare non-sensitive content or tests offline, then reconcile with this file when the checkout is reachable. Finish the recurring work only when every required milestone is verified or Maninder stops it.

### Multi-agent ownership

For independent tasks in the active milestone, assign separate owners and inputs; for the voice milestone, separate the playback-routing audit from offline generation and asset-size review. The integration owner reconciles both findings, limits each write to its assigned files, and runs the final acceptance checks. Only the integration owner checks off completed items. Use this same playbook on the next scheduled run rather than starting a duplicate loop or assuming a previous worker is still running. Dependent milestones stay in order.

## Git checkpoint after every verified change

Make a focused local commit for the verified files. Review staged paths and exclude unrelated work, the held level draft, child data, real recordings, credentials, model weights, caches and build output. Never force-push.

Maninder requested a GitHub push after verified milestones. The existing origin was confirmed public on December 3, and the repository is linked to Vercel. No push until the destination/audience is confirmed and a push to the chosen branch is verified not to trigger deployment. Do not change repository visibility or hosting settings without authorization. Record the actual commit and remote branch only after verification.

- [ ] **Blocked:** Confirm whether to use the existing public repo with deployment disabled or a private destination. Local work and commits can continue.

## Checklist

### Baseline and first story iteration
- [x] **Verified:** Existing browser v1 baseline has age paths, profiles, English/math/stories, parent controls, local recordings and recaps. See VERIFICATION.md for scope and limits.
- [x] **Verified in local browser:** The Shadow Show (ages 5–9), with five reasoning scenes, a retry that stays on the question, and saved progress that survives reload. The toddler path still excludes it. TypeScript, 65 tests and a private web build passed on 2026-12-03.
- [x] **Verified by automated behavior tests:** A Picnic with Mia records one completed session for the active learner, feeds their weekly story summary, and leaves the other learner's summary unchanged. This does not imply spoken-answer recognition.

### 1. Individual guide voices — browser verified
- [x] **Verified:** Generated a same-line audition for Pip, Sunny, Chase, Doraemon, Princess and K-pop. Use natural General American narration, gentle pacing and distinct synthetic voices. No performer imitation. Review clarity and comfort with a sample containing a pronoun, a verb and an adjective.
- [x] **Owner listening check complete:** Maninder heard all six candidates, said they sounded different and the samples looked good, and singled out Doraemon positively. Use these six candidates for the lesson-wide integration. This is not yet playback verification inside the app.
- [x] **Implemented and type-checked:** Shared lessons and pronunciation, picnic, guided stories and Chase drawer cues select the exact approved guide. The explicitly labeled original Chase sample remains a historical comparison. Shared fallback for legacy or missing cues is detectable in development and is not a distinct voice. Recording playback remains separate.
- [x] **Verified on the PC web preview:** All 1,910 clips match; TypeScript and 76 tests pass. Guided and ordinary samples routed correctly. Mute, unmute, profile switch and no-consent recording block passed with QA data only.
- [x] **Ready for local family review:** Native install size, offline launch and family listening in the full app remain separate checks.

### 2. Reading and grammar mastery levels, ages 5+ — in progress
- [x] **Verified locally:** Levels 1–3, five-question checks, private 4/5 unlocks, retry guidance, learner-specific persistence and parent summaries. Browser threshold/retry/reload and second-learner evidence is recorded below; automated regression coverage also passes. No release.
- [x] **Verified with synthetic QA learners:** All three checks, failed attempts, exact 4/5 retries, reload, two older learners and toddler exclusion. Parent isolation and duplicate prevention have behavior coverage.
- [ ] **Content reviewed; family listening pending:** Three levels progress from word jobs and pronouns to connections, inference and clearer language. Tightened one ambiguous Level 3 prompt to require naming both the carrier and the object. Automated tests confirm explanations appear only after scoring. Level 1 now has the recorded teacher below; family listening to its new lines and review of the read-along material remain open.

- [x] **Verified in the local browser:** Level 1's Follow your guide now reads the approved Mia sentence and three word explanations using the selected guide. The pointer marks red, rolls or It by the same cue that selects its bundled clip; the guide gestures and waits for the learner. Pause/resume, replay, reset, muted reading and entry into the check passed. Both Chase and Princess Luna played the new clips; desktop and 390-pixel layouts passed. Automated tests cover reduced motion, audio ownership and no progress earned from practice. Native behavior and family listening remain separate.

### 3. Spoken interaction — after voices and mastery
- [ ] **Pending:** Prototype parent-approved push-to-talk with a small set of expected answers; use adult or synthetic audio first. No always-on mic, cloud speech, accent scoring, or speech gate for level progression.
- [ ] **Pending:** Confirm offline recognition on the target Android device, then show a helpful response when the app heard a supported answer. Always give a touch fallback for denial, uncertainty or failure. Store neither test recordings nor transcripts by default.
- [ ] **Pending:** Verify microphone lifecycle and parent controls: denial, cancel, background stop, local permissions, existing replay/delete flow, and no upload.

- [ ] **Pending:** If speech recognition is unavailable, offer the already agreed beginner flow: hear the example, optionally record a short local reply with parent consent, and replay both clips. Taps remain usable without microphone access. On Android use the dedicated on-device recognizer only after checking device and English-language support. Do not rely on the generic offline flag; validate an expected phrase in airplane mode before declaring recognition ready. [Android recognizer](https://developer.android.com/reference/android/speech/SpeechRecognizer) · [Offline preference](https://developer.android.com/reference/android/speech/RecognizerIntent#EXTRA_PREFER_OFFLINE)

### 4. Family-ready validation
- [ ] **Pending:** Verify that learner profiles, the local progress database and retained recordings are excluded from both Android cloud backup and supported device-to-device transfer; airplane-mode testing is not a backup or transfer test. Use synthetic QA data. [Android backup and transfer rules](https://developer.android.com/identity/data/autobackup)
- [ ] **Pending:** Verify grade-appropriate content, narration across all six guides, independent profiles and parent reports, accessible touch targets and screen-reader flow, and progression/end-to-end restart in the browser.
- [ ] **Pending:** Verify installed Android on a real family device, including cold launch in airplane mode. Begin the installable family-device build after Maninder confirms the local experience. Browser and native exports are not proof. Do not publish to an app store. Ask for one supervised device test when ready.
- [ ] **Pending:** Summarize verified coverage, known limitations and remaining decisions. A public release is a separate decision.

## Family handoff after each testable iteration

Plan each work day around a piece that can be verified by Toronto evening. Proceed on reversible work while Maninder is at his weekday job. If a larger piece cannot be completed in one day, state the verified progress, blocker and next action by evening; do not mark unfinished work done.

Send one update after an iteration passes its checks. Include what changed, what passed or is still unverified, one short activity to try with the children, and one suggested improvement with its learning purpose. Do not send raw agent reports or repeat the same suggestion without new evidence. Ask for observations that will change the next iteration, not for grades or comparisons between children.

Keep a proposal backlog, not an automatic feature commitment. For early play, use simple pictures, naming feelings and choices with immediate consequences. For age five and up, build reasoning through clues and retelling, creativity through alternate endings or designs, healthy habits through sleep/movement/kindness stories, and money habits through age-appropriate choices about saving, spending and sharing. Avoid shaming, ranking, speed pressure, purchasing, advertising or promises about wealth. Suggest changes in this backlog once the current milestone is ready to review.

## Evidence log

| Date | Result | Evidence / next action |
|---|---|---|
| 2026-12-03 | First older story verified locally | Browser completed five scenes, tested a wrong answer and observed saved progress after refresh. Tutor progress and profile isolation are covered by tests. |
| 2026-12-03 | Mastery levels drafted locally; held | TypeScript, 68 tests, and local web build passed. Older profile unlock flow still needs a full browser walkthrough after voices. |
| 2026-12-03 | Voice gap confirmed | Guided picnic has a six-voice bank; the general lesson narrator mapping still shares Michael and Heart. Start with a six-voice same-line audition. |
| 2026-12-03 | Six audition clips verified | scripts/audition-guide-voices.py produced six independent 24 kHz mono WAVs; each had a distinct hash and served on the private 8087 preview. Family listening and app-wide rollout remain pending. |
| 2026-12-03 | Owner approved the listening comparison | Heard each guide in the PC preview. Use the approved candidates in the shared lesson bank; do not repeat the same audition. |
| 2026-12-03 | Voice integration in progress | Six compressed pilot clips passed hash, decoding and size checks. Guide selector passed TypeScript and targeted tests with routing not activated. Full local generation launched for 1,908 clips, stdout at .cache/tts/aa-guide-bank-full.out.log. Before another launch, verify the named process and resume only if stopped. Verify the full bank, then connect and test it in the app. |
| 2026-12-07 | Approved voices wired locally | Reused 1,908 clips and rendered only two missing Chase drawer lines. Full verification passed: 1,910 unique MP3s, 49,179,120 bytes. TypeScript and 73 tests passed. Separate web export: all 1,910 approved MP3s match SHA-256; 736 older WAVs still ship, 244.23 MiB total web output (not Android download size). Local preview browser approval timed out; no playback result. Next: six-guide browser playback and assess unused fallback audio before family handoff. Levels remain on hold. |
| 2026-12-07 | Six Picnic guide routes confirmed in Chrome | On the separate local origin in Incognito, each guide requested its exact intro MP3 (HTTP 200); the first Nova prompt matched, and active playback was visible for Pip and Chase. Paused UI driving when local input was detected. Still verify ordinary lessons, hints, guided stories and drawer, mute/profile switching, and private-recording behavior before moving to levels. |
| 2026-12-07 | Added playback regression checks without driving the desktop | TypeScript and all 76 tests passed. The real AudioProvider, with fake player and synthetic audio, now has coverage for ordinary words, lesson hints, explicit story and drawer voices, mute, learner switching and rejection of delayed replay from a former learner. These tests do not replace the remaining browser or native checks. Next: resume the dedicated preview when it is safe to drive. |
| 2026-12-07 | Browser voice milestone verified; two UX issues fixed | Exact local HTTP hits for all six Picnic intros, Pip and Doraemon practice, Nova retry hint, Doraemon bench hint, and both Chase drawer cues. Verified mute/unmute, learner switch and blocked microphone without consent. Rebuild verified 1,910 clips; 76 tests passed. Local 841f8d7 checkpoint contains shared guide playback, approved audio and focused tests only. Other local work was preserved, nothing pushed. Android playback and install size unverified. |
| 2026-12-07 | Began mastery browser validation | On the synthetic older profile, 1/5 kept Level 2 locked and showed explanatory feedback; a 5/5 retry unlocked it. The unlock survived a reload, and the synthetic toddler profile showed no mastery panel. The exact 4/5 threshold, a second older learner, Levels 2–3 and animated teacher remain to check. |
| 2026-12-07 | Validated three mastery levels in browser | Older QA learner: Level 1 at 4/5 unlocked Level 2; Level 2 at 3/5 stayed locked, then 4/5 unlocked Level 3; Level 3 at 5/5 showed the end. All three completed badges survived reload. A second age-five QA learner started at Level 1 and earned their own unlock without changing the first learner. No real profiles or recordings used. |
| 2026-12-07 | Put the interactive teacher in the private review app | Real app entry: Big Explorer, Level 1, Follow your guide. Verified adjective, verb and pronoun explanations, clue reset and quiz entry in browser; focused tests cover pointer, reduced motion and no progress change. Updated the existing PC review link without changing its origin or storage. This pass is text-guided; exact recorded voice clips, timing, narrow-screen QA and Android remain open. |

| 2026-12-07 | Added recorded teacher cues and pause/resume | All four teacher cues are bundled in each approved guide (24 clips, 601,560 bytes). Full bank: 1,934 MP3s, existing 1,910 entries unchanged. TypeScript, 86 tests / 18 suites, guardrails, web export and release checks pass. Teacher outline and audio use the same cue, with no timing estimates; pause/resume ownership and muted reading have tests. Embedded-browser dev bundle loading timed out; use the verified static export for final desktop/phone interaction checks before marking the teacher verified. |

| 2026-12-07 | Narrated Level 1 teacher verified in exported browser app | Chase: adjective/verb/pronoun cues, replay, pause/resume, reset, sentence playback, mute and quiz entry. Princess Luna: sentence and clue playback/pause after guide change. Exact word pointer stays with the selected cue; 390px document width matched viewport and text stayed readable. Corrected pause text for sentence playback, reran 6 focused teacher tests and rebuilt/rechecked export. Final browser logs contain no warnings/errors. Screenshots: docs/previews/grammar-teacher-desktop.jpg and grammar-teacher-phone.jpg. All 86 tests / 18 suites and TypeScript passed; static preview helper passed 21 HTTP checks. Local export: 1,934 approved MP3s, 244.81 MiB total including legacy audio, zero model weights. Keep the loopback review server available; no push/deployment. |

| 2026-12-07 | Saved focused local teacher checkpoint | Local main commit a5a0873c4c9ad5306b346addbb345d3c66bdf599 contains the teacher module, its standalone tests, cue scripts/assets, pause/resume safeguards and loopback preview runner. The larger story/mastery integration drafts and unrelated working files remain outside that checkpoint and are preserved. No remote branch was changed; no push or deployment. |
