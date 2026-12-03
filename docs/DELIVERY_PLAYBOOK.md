# AA Learning delivery playbook

Last updated: 2026-12-03. Owner: Maninder. This is the working checklist for every human or agent iteration in this checkout.

## Current priority: six distinct, warm voices

Do the voice milestone before doing more level work. Preserve the local level draft; do not discard it, finish it, or publish it ahead of the voice milestone. Stay local and private unless Maninder separately authorizes a release.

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

### 1. Individual guide voices — active
- [x] **Verified:** Generated a same-line audition for Pip, Sunny, Chase, Doraemon, Princess and K-pop. Use natural General American narration, gentle pacing and distinct synthetic voices. No performer imitation. Review clarity and comfort with a sample containing a pronoun, a verb and an adjective.
- [x] **Owner listening check complete:** Maninder heard all six candidates, said they sounded different and the samples looked good, and singled out Doraemon positively. Use these six candidates for the lesson-wide integration. This is not yet playback verification inside the app.
- [ ] **In progress:** Apply each approved voice consistently to shared words, phrases, lessons, stories, questions, hints and corrections. Inventory every audio path so character selection cannot silently revert normal lessons to a shared default. No network speech calls or model weights in the app.
- [ ] **Pending:** Verify all six guide paths with real playback, sound-off behavior, coverage tests, asset checks, download/install size, and family listening. Record any deliberate fallback and don't count it as distinct.
- [ ] **Pending:** Mark this milestone verified and obtainable for family review before resuming further level work.

### 2. Reading and grammar mastery levels, ages 5+ — hold until voices
- [ ] **Local draft exists; hold:** Levels 1–3, a five-question check, private 4/5 unlock, retry guidance, learner-specific saved unlocks and parent summary. TypeScript and 68 tests passed; private web build starts. Full browser pass/fail/retry and reload walkthrough is not yet verified. No release.
- [ ] **Pending:** Check practice and mastery across all three levels with two older test profiles and a toddler. Verify failed attempts don't unlock, a successful retry does, refresh retains only the right learner's passes, and toddler play is unchanged.
- [ ] **Pending:** Verify that reading and grammar grow in difficulty: naming/describing/action words and pronouns in sentences, then connections and inference, then multiple clues and clearer language. Listen to the narration and make sure the check teaches through explanations without revealing answers before scoring.

- [ ] **Pending, feasible:** Embed a virtual teacher inside a level. Prototype one narrated grammar lesson where the selected guide turns or gestures while a soft animated pointer and spoken cue highlight the exact word, picture or line being taught. Start with “Mia rolls the red ball. It rolls past the little box.” Point to red when describing the adjective, rolls when explaining the verb, and it when explaining what the pronoun replaces. Keep it scripted, offline and replayable; no live generative teacher or microphone is required for this. Pair cue IDs with short bundled clips so voice speeds cannot drift from the pointer. Support pause, replay, mute, reduced motion with a static outline and a screen-reader-friendly explanation. Verify sync, pointer placement and contrast on narrow and wide screens before expanding.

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
