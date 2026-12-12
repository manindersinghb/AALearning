# Android review checkpoint

**Deferred on 4 November 2026:** the user requested browser testing while features are developed. Keep this checklist for the later Android review; it is not a prerequisite for current feature work. The session QR/link below is historical and may require a fresh server/address when testing resumes.

Reported device software: Android 17 / Samsung One UI 9.0. The exact model is not yet recorded. The user accepted the overall sound of the local Kokoro voices; this does not mark the physical-device checks below complete.

**Current voice expectations, December:** The older November handoff below predates the approved six-guide bank. For later device review, expect Pip/Michael, Sunny/Puck, Chase/Onyx, Doraemon/Fenrir, Princess/Heart and Nova/Bella. Test the current bundled clips; the two-voice November expectations are historical.

## Review handoff — 4 November 2026

The web preview was restarted at http://127.0.0.1:8081/. The phone preview was restarted on port 8082; its Android manifest is reachable through the computer's Wi-Fi address and reports Expo SDK 58. The current phone link is `exp://192.168.1.7:8082`.

Connect the Samsung and computer to the same Wi-Fi, open a compatible Expo Go app, and scan [this QR code](previews/samsung-expo-go-2026-11-04.png). Keep the computer and phone preview running. The link/QR is specific to this review session; regenerate it if the computer's Wi-Fi address changes. Expo documents the [QR and same-network workflow](https://docs.expo.dev/get-started/start-developing/).

Start with this short pass:

1. Select Sunny and play **Say hello**, **apple**, its usage example and a story page. Confirm Michael is heard and note any pronunciation or pace issue.
2. Select Princess Luna and repeat the same prompts. Confirm Heart is heard. Switch profiles and confirm each guide choice is remembered.
3. Complete one English or counting activity, reopen the project, and confirm progress remains separate for the two profiles.
4. Before granting parent consent, tap recording and confirm no microphone permission prompt appears. Then use a private parent PIN and test consent, device permission denial, recording/replay and deletion using the full list below.
5. Check the 15-second recording limit, background interruption, large system text and reduced motion.

Report the device model, guide, activity/word, expected result and actual result. A short text report is enough; keep child recordings and the parent PIN on the device. All physical-device results remain unverified until this pass is performed.

## Expo Go review

Keep the phone and development computer on the same Wi-Fi, start `npm run phone`, and open AA Learning in Expo Go using the current QR code. Reload the project to use the accepted voice pack.

- [ ] Choose Sunny or Doraemon and hear Michael; choose Princess Luna or Nova and hear Heart.
- [ ] Try an isolated word, its usage/grammar example, a number prompt and a story page. Note any word that sounds wrong or rushed.
- [ ] Complete an activity, close and reopen the project, and check saved progress.
- [ ] Switch profiles and check that progress and guide choices stay separate.
- [ ] Before parent consent, tap recording and confirm no device microphone prompt appears.
- [ ] In the parent area, choose a private PIN on the device and enable recording for one child. Do not send the PIN in chat.
- [ ] Decline the device microphone prompt and check that listening and tap activities still work.
- [ ] Allow the microphone through the device's Expo Go permissions, then record, stop and replay a short practice clip.
- [ ] Reopen the project and replay the saved clip; delete that test recording from the parent area.
- [ ] Check the 15-second limit and that recording stops when the app backgrounds.
- [ ] Check parent PIN delay after repeated wrong attempts, background closure and inactivity timeout.
- [ ] Check touch targets, text size, safe areas, headphone volume and reduced motion.

Record the activity/word, chosen guide, expected behavior and actual behavior for any problem. Screenshots are useful for layout issues, but avoid sharing child recordings or private PINs.

## Standalone build review

Expo Go depends on the development server and is not the offline cold-start test. After preparing an installable standalone build:

- [ ] Install and open the app once.
- [ ] Enable airplane mode and cold-start it.
- [ ] Check packaged voices, artwork, English, counting and stories.
- [ ] Check profile/progress persistence, recording, replay after restart and deletion.

An installable APK and the standalone checks have not yet been completed. See `VERIFICATION.md` for checks already performed on the framework.

## Offline spoken-answer pilot (not enabled)

Start with one optional Level 1 practice prompt, "Which word describes the ball?", with the present tap response left available. Verify with adults or synthetic samples first. Do not enable on the family device until the checks below pass.

- Parent approval is per learner and specifically for spoken-answer recognition, separate from saving a practice recording. Before approval, keep the microphone idle and continue to offer taps.
- The pilot requires Android 13 (API 33) or newer, even though the dedicated recognizer was introduced in API 31. Create only an on-device recognizer and call checkRecognitionSupport with the same intent used for listening. Require en-US in installedOnDeviceLanguages; supported, pending, and online languages are not evidence of an installed model. If support is absent, times out, or cannot be checked, use taps. Never create a default recognizer or trigger a model download. See [SpeechRecognizer](https://developer.android.com/reference/android/speech/SpeechRecognizer) and [RecognitionSupport](https://developer.android.com/reference/android/speech/RecognitionSupport).
- Use one explicit press-to-start with a visible listening state, a stop/cancel control and a deadline. Stop and discard late results on dialog exit, timeout, app background, learner switch, or consent removal. Denial, unavailable model, and uncertainty all keep the tap route usable.
- Evaluate only the agreed word (or a short, exact accepted phrase); never carry the transcript out of the native recognizer, save it, log it, send it, or use it for scoring/accent evaluation. Show a neutral "Try tapping an answer" if recognition is uncertain. Only the confirmed practice outcome may change the current screen; level checks remain touch-only.
- Verify cold launch in airplane mode in a standalone test build, not Expo Go. Exercise accepted word, wrong word, silence, no installed model, permission denial, consent revoked, close during listening, and rapid profile switch. Confirm no captured audio or text is retained and the quiet/unsupported path never records. Report device and OS, never the PIN or a recording.

Native acceptance details (not a proof of device behavior):
- A custom Android build is required; Expo Go cannot load the new bridge. Use a synthetic learner and an adult volunteer. Turn Wi-Fi off as well as enabling airplane mode, since Wi-Fi can be re-enabled in airplane mode.
- Require a resumed, focused activity and parent-approved explicit use before any permission prompt. Recheck permission, active attempt, learner and consent after async permission or model-support callbacks. If leaving the screen, losing focus, switching learner or withdrawing consent, invalidate callback identity before canceling and destroying the recognizer.
- On the main thread, use a unique listener/recognizer for each attempt and release both for all outcomes. Test tapping stop then restarting, old callbacks during the second session, opening the notification shade, pressing Home and locking the screen, during both readiness checks and listening.

### Isolated adult QA handoff (not part of the family app)

1. **Compile first, without recognition.** Run `node scripts/check-android-speech-compile.mjs` from the main checkout for a read-only prerequisites report. Then use a disposable project-local Android QA workspace with a distinct app ID and no family database. In that workspace only, link the draft module while leaving `PILOT_ENABLED=false`. Record the Android SDK, Gradle and JDK versions and the compile result. Expo Go and a JavaScript export cannot validate the Kotlin bridge.
2. **Test listening separately, after approval.** In the QA workspace only, use a fixed sample learner and the word *red*. Give the adult a separate consent control, an explicit Start button, a visible Listening state, Cancel and an always-available tap answer. Do not display or log the recognizer's raw output. Do not change the production config or share the QA install with children.
3. **Exercise the failure cases offline.** Cold-start the test app in airplane mode with Wi-Fi off. The spoken word *red* may return a match; an unrelated word, silence, denied microphone permission or missing en-US model should fall back to taps. Revoke consent or background the app during setup, then cancel and immediately retry during listening. Cancel while Start is queued, before the recognizer exists, and verify from native evidence that this canceled attempt never starts listening. A late callback must not affect the next attempt. A JavaScript-only simulation cannot validate native dispatch order. Confirm the system microphone indicator goes away, the tap answer stays usable, and neither speech nor text is retained or logged.
4. **Record only pass/fail and device context.** Keep the device model, OS/API level, installed language status and result for each case. Keep recordings, text and the family PIN off the report. Do not enable family use based only on compilation or synthetic tests.


## Android backup and transfer privacy gate

The standalone app is designed to keep learner profiles, progress and practice recordings on the phone, not to restore them on a replacement device through Android backup. Android can treat cloud backup and device transfer differently; see [Android Auto Backup](https://developer.android.com/identity/data/autobackup). Keep this gate open until both packaged configuration and device behavior have been checked.

- Inspect the **final merged release manifest** and packaged XML, not only Expo config: legacy full-backup rules and modern cloud, direct device transfer and applicable cross-platform rules must exclude the app's private data. No permission change is required to configure these exclusions.
- Use only a separate debug app ID, disposable test devices or emulator snapshots, a synthetic learner, and an adult sample. Add a known progress marker and an adult sample clip. Verify ordinary close/reopen retains both before testing transfer. Never use a family profile or a production backup account.
- On a fresh test target, verify backup/restore and OEM device-to-device transfer separately. Verify neither the synthetic learner, its progress, nor the clip is restored. If a relevant transport or supported phone is not available, record that mode as unverified. Do not treat an offline cold launch as proof of backup exclusions.


### Validate decoded APK backup evidence

Use the final standalone APK built for the intended application ID, not the source manifest or Expo introspection output. With an already available Android artifact inspector, decode the packaged `AndroidManifest.xml` and the two compiled XML resources referenced by its application element. If the inspection prints numeric resource IDs, resolve them using that same APK's resource table and verify the referenced XML files before preparing the evidence. Never substitute a source config file or relabel an unverified resource.

Under a project-local ignored folder such as `.local/`, save a JSON object with three strings: `manifest`, `legacyRules`, and `modernRules`. Keep only decoded XML evidence, no raw learner information. The manifest evidence must use the resolved symbolic references for the two backup resources. Use JSON encoding for XML strings rather than hand-escaping copied text.

Run `node scripts/verify-android-backup-evidence.mjs .local/android-backup-evidence.json <expectedApplicationId>` with the independently known application ID from the build configuration. Keep the APK hash with the inspection notes so the evidence stays tied to the build. A passing result only checks the supplied XML. It does not extract or verify APK provenance, inspect DEX for the disabled speech pilot, or substitute for cloud restore and direct-device transfer tests on disposable QA devices.

## Supervised optional recording acceptance after the December cancellation fix

This is an open manual gate for the existing saved-voice practice, separate from the disabled speech recognizer. The 212-test browser release uses synthetic capture fixtures and verifies the no-consent route without accessing a microphone. Do not label it an actual microphone test.

- Use a fresh isolated QA origin or a disposable standalone app ID, a synthetic learner and an adult voice. The parent completes any PIN/consent controls and microphone prompts; do not use family progress, a child's recording or a production backup account.
- Verify Record without consent never requests microphone access and that listening/touch practice still works. After explicit consent, verify denial and later explicit retry. No capture should begin automatically on returning to the app.
- Start a short adult sample and use Cancel, Close, backgrounding, learner/word changes and consent removal. Check that the operating-system microphone indicator clears and that canceled output does not appear among retained recordings. Include a prompt/setup delay where the platform permits it; synthetic late-acquisition tests remain separate evidence.
- During pending cancellation, verify touch practice can continue while another recording stays unavailable until cleanup settles. A late setup result must not start capture or save output for the next word/learner.
- Verify explicit Stop and the fifteen-second limit retain only the intended adult sample. Replay it locally; a newer reference-playback request, mute or leaving the activity must supersede any pending saved-voice replay. Delete the disposable sample through parent controls and verify it no longer plays after reload.
- Record only platform/browser or device/OS, build hash and pass/fail observations. Keep audio, transcripts and the parent PIN out of evidence. Android SDK/JDK/Gradle compilation, native microphone behavior, offline cold launch, backup and device transfer remain separate gates. Physical-device testing is still deferred by the user.

## Prepared project-local compile prerequisites - 11 December 2026

This is a reviewable setup plan, not an installed toolchain or compile result. Read-only inventory found JDK/JRE 1.8.0_241 in the conventional Java directory and javac 8 on PATH, no Android Studio bundled runtime at its conventional path, and no configured compatible SDK/JDK/wrapper in the existing preflight. This does not enumerate every possible installation on the computer.

Installed React Native Gradle metadata selects AGP 9.2.1. Its [official compatibility table](https://developer.android.com/build/releases/agp-9-2-0-release-notes) specifies Gradle 9.4.1, JDK 17 and SDK Build Tools 36.0.0. The installed Expo compileSdk fallback is 36. The generated native build must confirm its actual settings and Kotlin compatibility; a source version table does not prove the build works.

| Component | Intended checkout-local destination | Setup scope |
|---|---|---|
| Temurin JDK 17 archive | `.cache/android-toolchain/jdk/` | Verify vendor SHA-256 before extraction; use only for this project's child build process. |
| Android command-line tools and SDK | `.cache/android-toolchain/sdk/` | Verify official archives; install only the generated project's required platform/build packages. |
| Gradle distribution and dependency cache | `.cache/android-toolchain/gradle/` | Use the generated wrapper and verify its pinned distribution; confirm compatibility before compiling. |
| Android user state, logs and temporary files | `.cache/android-toolchain/` | Set process-local cache/temp paths through the project runner. |
| Isolated compile workspace | `.cache/android-qa/` | Separate adult QA application ID and synthetic state; no family database or live app changes. |

Use [Temurin archive installation](https://adoptium.net/installation/archives) rather than a global installer, registry changes or permanent PATH edits. Android now documents [the Android CLI SDK commands](https://developer.android.com/tools/agents/android-cli/commands/sdk) and marks sdkmanager deprecated. Pin the selected tool version and use its explicit SDK path; do not silently upgrade system packages.

The [Android SDK download terms](https://developer.android.com/studio) require agreement before downloading; [SDK package licenses](https://developer.android.com/tools/sdkmanager) also require acceptance. Obtain Maninder's explicit agreement to these terms before performing that setup. No SDK archive or JDK has been downloaded, no license has been accepted and no environment setting has been changed during this review. Compile only after the prerequisite gate passes; retain `PILOT_ENABLED=false`, keep recognition out of the family build and leave physical-device testing deferred. APK inspection, microphone behavior, offline launch, backup and transfer still require their own evidence.

**Approval recorded, 11 December:** Maninder selected "Approve project-local tools and SDK terms" in this chat for JDK17, SDK36, Gradle and isolated compile checks. Proceed only inside the checkout and reviewed cache paths, using process-local environment values. This approval does not authorize microphone/device use, enabling recognition, global installation or app-store publication. Tool download/checksum and actual compiler evidence must be added after setup; the review above is not installation evidence.

**Setup follow-through:** [ANDROID_COMPILE_EVIDENCE.md](ANDROID_COMPILE_EVIDENCE.md) records the installed tools, checksum receipts, deliberately isolated SDK36 override and actual compiler status. The family framework default is SDK37; the preflight now reports that default. Do not change global settings to make the root inventory pass or treat this compile-only workspace as an installed family app.
