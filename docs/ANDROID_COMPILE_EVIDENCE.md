# Isolated Android compile evidence

11 December 2026. This record concerns the disabled speech bridge in an adult compile workspace. It does not establish a working installed app, microphone behavior, recognition, offline launch, backup or device transfer.

Maninder explicitly approved checkout-local JDK 17, Android SDK, Gradle, SDK terms and isolated compile checks. Tools, downloads, temporary files, Android state and Gradle caches are inside `.cache/android-toolchain/`; the generated workspace is `.cache/android-qa/`. No global installer, registry update or permanent environment change was used. The approved setup and device gates are in [ANDROID_TEST_CHECKLIST.md](ANDROID_TEST_CHECKLIST.md).

## Verified setup

| Tool | Actual version and evidence |
|---|---|
| Temurin JDK | 17.0.21.1+2, Windows x64 portable ZIP. Vendor SHA-256 `eafba0944f777abdc74d5aad16049c9b5a1275b6ce99e2939ba9f7f3e6f08c87` matched before extraction; `java -version` passed. |
| Android command-line tools | 24.0, official archive `commandlinetools-win-17093898_latest.zip`. Vendor repository SHA-1 matched; independently recorded SHA-256 `38b020bc7228564ced7ca5657410569f2528e1a64d4987d9a3eb5ca19c2fdf4a`. Archive entries were checked for traversal and links before project-local extraction. |
| Android CLI | 1.1.17123800, official Google HTTPS binary, valid Google LLC Authenticode signature. Local SHA-256 `ab6e6a17a700c377561d0e34ddfd14703ce12edc9434224033bfd544326e005b`; this is a local receipt, not a separately supplied vendor checksum. Metrics disabled. |
| SDK platform | Android 36, revision 2; package metadata and `android.jar` installed in the project SDK. SDK license acceptance is recorded locally. |
| Build Tools | 36.0.0, installed by the official CLI into the same SDK. |
| NDK | React Native's pinned 27.1.12297006 (r27b), installed by the official CLI after Gradle required it during configuration. |
| Gradle | 9.4.1, launched successfully on the local JDK. The wrapper verifies official SHA-256 `2ab2958f2a1e51120c326cad6f385153bb11ee93b3c216c5fccebfdfbb7ec6cb`. |
| Resolved Kotlin plugin | Gradle reports 2.2.10, overriding the RN catalog's 2.2.0; included Expo plugins also have their own compilation versions. Gradle's embedded Kotlin 2.3.0 is not the app Kotlin plugin version. |

Official references: [Temurin archives](https://adoptium.net/installation/archives), [Android CLI](https://developer.android.com/tools/agents/android-cli), [SDK install command](https://developer.android.com/tools/agents/android-cli/commands/sdk_install), [AGP 9.2 compatibility](https://developer.android.com/build/releases/agp-9-2-0-release-notes).

## Isolation and repeatability

The minimal QA entry imports Expo registration, React and a Text component, with no family app, learner state or recording UI. Its application ID is `family.aalearning.adultqa`; RECORD_AUDIO is explicitly removed. Only the copied module has an enabled Expo module config. Both root and copied `PILOT_ENABLED` values remain false, and root Android autolinking excludes the bridge.

`scripts/run-android-qa.mjs` validates project paths, rejects parent segments and source links, checks QA identity and disabled flags, verifies Java/Kotlin copies against current source, requires the official checksum-pinned Gradle wrapper and allows only inventory or module compiler tasks. Child-process Java, Android, Expo, npm, Gradle and temporary paths are local. Deprecated Android preference variables are removed to prevent conflicting location semantics. Automatic SDK and Java toolchain downloads are disabled. No device-install task is allowed.

The installed RN catalog defaults to compile SDK 37 / Build Tools 37.0.0. This isolated check deliberately uses the approved SDK36 / Build Tools36.0.0 override; the family configuration is unchanged. The read-only preflight now reports the actual framework default rather than Expo's older module fallback. A successful SDK36 bridge compile would not prove a complete family app build with SDK37 defaults.

Commands after verified tool setup:

```text
node scripts/run-android-qa.mjs prepare
node scripts/run-android-qa.mjs prebuild
node scripts/run-android-qa.mjs gradle :aa-offline-speech:compileDebugKotlin :aa-offline-speech:compileDebugJavaWithJavac
node --test scripts/run-android-qa.test.mjs scripts/check-android-speech-compile.test.mjs
```

Eight focused Node checks passed for inactive root autolinking, independent prerequisites, path boundaries, unchanged parent environment, stale Java/Kotlin copies and wrapper host/version/checksum rejection. Project guardrails passed. These are tooling checks, not native acceptance.

## Compiler status

**Verified:** Both `:aa-offline-speech:compileDebugKotlin` and `:aa-offline-speech:compileDebugJavaWithJavac` completed successfully. The successful build took 3m8s: 47 actionable tasks, 19 executed and 28 up to date. The native source needed no changes.

Recorded SHA-256 for all 19 generated class files. `AaOfflineSpeechModule.class` is `8f6d5dc57e600a6b6c41562e597feb4b259bf175cc6ee8efbc5a6601761187fa`; `CancelledAttemptGuard.class` is `fa756a84668f74de0108e03bdd09be7f3f7f5e9d458ac6c1f0d1b374107410df`. The local JDK's `javap` confirmed the compiled file facade contains `PILOT_ENABLED = false`. The successful log hash is `091518858afdbb3984fb6481c1fe25d99e85cdac595fdc67096a1992782257e3`.

Source hashes before/after compilation match for the root app config, disabled module config, module Gradle file, Kotlin bridge and Java cancellation guard. The copied module matches current source and root autolinking still excludes it. No microphone, device, family storage, production module config or native source was changed. Framework deprecation warnings and the unused platform-tools warning remain in the log; no device tools were needed for these compiler tasks.

The first attempts exposed conflicting deprecated/current Android preference variables and a missing pinned NDK. Both prerequisite issues were corrected inside the project; the final build above passed. Eight focused tooling checks and project guardrails passed. CI also runs the focused Node checks.

**Open:** A full family APK with its normal SDK37 defaults, packaged backup/DEX inspection, native behavior, actual microphone cleanup, installed en-US recognition, audible accessibility, family listening, offline launch and backup/transfer still need their own evidence. Physical-device testing remains deferred. This compiler result does not enable the pilot.

Ignored receipts: `.cache/android-toolchain/downloads/verified-archives.json`, `downloads/android-cli-receipt.json`, `gradle-version.log`, `sdk-install.log`, `ndk-install.log`, `qa-autolinking.json`, `compile-context.json`, `compile-result.json`, `disabled-bridge-javap.txt` and `compile-*.log`. Keep these local; no child data, recording, transcript, PIN, credentials, model weights or build outputs belong in Git.

## Published checkpoint

Source/main `2b2f05a05bb5e0a5dbba42041e6a018c723cf21e` includes the guarded runner, corrected inventory, eight checks, CI step and this compile record. [GitHub CI](https://github.com/manindersinghb/AALearning/actions/runs/48911388991) and the existing [Vercel deployment](https://vercel.com/b2-b-lead-generation-engine/aalearning/5j4oDvMwHB2jRJWFdZBawD3vx3jX) succeeded. The hosted browser app bytes match the previous reviewed build; source/audio behavior is unchanged by this tooling checkpoint. Native tools, generated QA project, compiled classes and receipts stay local. See DEPLOYMENT.md for post-deployment verification.
