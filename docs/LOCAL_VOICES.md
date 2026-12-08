# Free local US English voices

The user selected the free local option and chose Michael (`am_michael`) for male guides and Heart (`af_heart`) for female guides after comparing six voice samples. We use Kokoro-82M v1.0 through kokoro-onnx 0.6.1, at speed `0.82`. Both voices are listed as American English by the model author. Synthesis runs on the development computer using CPU; the app loads generated audio assets, not the model.

## Expanded curriculum pack

The active pack is kokoro-334d8d91cff9ea14, with 556 clips (278 scripts per voice), 3117.02 seconds of audio and 142.71 MiB of PCM WAV files. All technical integrity/format/level checks pass. Model weights remain development-only. Audio size is a packaging consideration for the later Android milestone; no new provider account is needed.

Curriculum text comes from src/data/curriculum.ts through npm run curriculum:sync; legacy prompts are preserved in scripts/legacy-narration-scripts.json. Repeated generation can reuse verified unchanged clips. Restart the web preview with --clear after a new asset pack to refresh Metro’s file map.

## Limits and tradeoffs

The local model has no provider account, monthly credit quota or per-generation service bill. Generation still uses local hardware, disk space, electricity and developer time. Replay of bundled audio has no provider usage charge with either this workflow or cloud-generated clips.

Kokoro has a fixed voice set and fewer expressive controls than the hosted candidate. The author flags very short utterances and overly long passages as potential weaknesses. Individual words, grammar examples and story delivery need a listening review. Voice quality differs between voices; using `en-US` is not a guarantee that every pronunciation is correct. There is no automatic speech assessment in this change.

An ElevenLabs account enables its hosted models and voice tools. Its free account has monthly credits; paid plans add capacity and features. Voice/API availability depends on plan. Its voice library and delivery controls provide more options for expressive narration; that does not replace listening and pronunciation review. Cloud generation can still produce bundled audio for offline use, but authored lesson text is sent to the service during generation.

Sources: [Kokoro model](https://huggingface.co/hexgrad/Kokoro-82M), [voice limits and US voices](https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md), [runtime](https://github.com/thewh1teagle/kokoro-onnx), [ElevenLabs models](https://elevenlabs.io/docs/overview/models), [account plans](https://elevenlabs.io/pricing), [voice library access](https://elevenlabs.io/docs/eleven-creative/voices/voice-library).

## Reproduce on Windows

The current checkout already has the isolated environment and weights under `.cache/tts/`. In a fresh checkout, use Python 3.10–3.13 and keep caches local:

```powershell
$env:TEMP = Join-Path (Get-Location) '.cache\tmp'
$env:TMP = $env:TEMP
$env:PIP_CACHE_DIR = Join-Path (Get-Location) '.cache\pip'
New-Item -ItemType Directory -Force -Path $env:TEMP | Out-Null
python -m venv .cache/tts/venv
.cache/tts/venv/Scripts/python.exe -m pip install -r scripts/local-tts-requirements.lock.txt
python scripts/download-local-tts.py
```

The download helper fetches a pinned maintainer release and checks the release SHA-256 digests. Model and voice weights total roughly 337 MiB; they remain in the ignored cache and are not bundled into the child app. The wrapper uses the MIT license and the model's weights use Apache 2.0; retain upstream source/license information when redistributing those components.

```powershell
npm run voices:local -- --plan       # no synthesis or network request
npm run voices:local -- --samples    # eight listening samples; no activation
npm run voices:local -- --generate   # both complete banks, then activation
.cache/tts/venv/Scripts/python.exe scripts/check-local-audio.py
```

`scripts/local-voices.config.json` selects voices and pace. Content/settings/model hashes identify each generated pack, so changing a voice or script creates another pack without destroying the prior one. Audio is 24 kHz mono PCM-16 WAV. The two complete banks are activated together only after all 106 files pass hash checks. Parent recordings and progress are untouched.

Generation has no speech API calls. Technical checks cover files, integrity, format, non-silence and clipping; they do not establish human-level naturalness or pronunciation accuracy. The user accepted the overall male/female voice quality and approved continuing with this setup. Keep checking individual-word pronunciation as lessons expand.

## Guided picnic pilot

Open the local home screen and choose **Try a guided lesson**. Each guide reads its own introduction, prompts, hints, examples and closing line. The child answers with picture taps and chooses when to move on.

The Kokoro pilot voices are Pip/Michael, Sunny/Puck, Doraemon/Fenrir, Princess Luna/Heart and Nova/Bella. Chase uses the reference-based pack described below. Run `npm run voices:local -- --tutor` to rebuild the original Kokoro bank from `src/data/tutorLesson.json`.

For family review, compare guide introductions, then listen to the same apple question in a few voices. Mark any words that sound clipped, flat or unclear. Use the preferred voices and timing for a story with interactive pauses before expanding to the remaining lessons.

### Chase picnic and drawer story

In the guided lesson picker, Chase reads the picnic introduction. **Hear the original sample** plays the WAV the user preferred and **Play the drawer story** opens the two-turn listening exercise using cuts from that recording. The source dialogue matches Qwen's Voice Design demo example. The WAV contains no stock speaker ID.

Chase's 11 picnic clips use PocketTTS INT8 with the original top-drawer cue as the synthetic voice reference. Each clip's caption and hash are recorded in the pack manifest. A local transcription check covered all 11 lines, accepting the spelling variants of *pear* that sound the same. Family listening is the check for warmth and delivery.

For development, install `sherpa-onnx==2.0.1` and its core dependency together into the shared Sherpa runtime at `.cache/tts/chase-zipvoice/runtime` using the project Python environment. Put the seven PocketTTS model files from the [official CPU example](https://k2-fsa.github.io/sherpa/onnx/tts/pocket.html) in `.cache/tts/chase-pocket/models`. Generate the pack with `npm run voices:local -- --chase` or use `--chase --sample` for three review clips in the cache. Use `--chase --reuse <pack-id>` to copy clips whose text and generation settings match a prior pack. Authored overrides live in `src/data/chasePicnicScript.json`.


## Interactive picnic story - 20 November 2026

Open **Try a guided lesson**, choose **Chase** or **Doraemon**, then **Play Mia's picnic story**. Three picture scenes practice under/on, a polite request and helping a friend. Each answer triggers a short scripted response; the child chooses when to continue. Spoken choice previews, replay, hints and a say-it-with-me example support the conversation. This pilot does not request a microphone, assess speech or save curriculum progress.

Each guide has 13 bundled clips. Chase uses the approved synthetic reference with local PocketTTS INT8; Doraemon keeps Kokoro Fenrir at speed 0.97. Scripted turns live in src/data/tutorStory.json. Regenerate using npm run voices:local -- --story --guide chase or --guide doraemon. Unchanged verified clips are reused; --retry-cue <cue-id> regenerates one line. Runtime environments and weights remain under .cache/tts/.

All 26 active clips passed hash, PCM format, duration, non-silence and clipping checks and are present in the web export. A local developer transcription review matched the lines, allowing the natural contraction Here is/Here's in Chase's response. These checks support content review; family listening still determines warmth, pronunciation and pacing.


## Narrated grammar teacher - 7 December 2026

Level 1's Follow your guide uses four teacher:* cues: the whole sentence, adjective, verb and pronoun. The visible word outline and its narration share one cue ID. Each explanation stays on the chosen word until the learner chooses another; no estimated duration controls the pointer. All six approved guide profiles have the same four authored scripts in their own voices. Pause/resume keeps the existing player source, replay starts the same cue, and mute retains the explanation. Closing practice, switching learner/guide and muting cancel the old paused session.

Teacher scripts and word positions live in src/data/teacherLesson.json. Rebuild with the existing project Python scripts/generate-guide-bank.py --full and verify with --verify-full. The bank contains 1,934 distinct MP3 files, with 24 teacher clips adding 601,560 bytes; the prior 1,910 guide/cue records are unchanged. Full local integrity/decoding and export SHA-256 checks passed. Family listening to the new lines and native playback remain separate checks.

Use npm run build:web followed by npm run preview:web -- --port 8081 for a loopback-only preview of dist/web. Expo development preview remains npm run web. No publishing occurs in either command.


## Level 2 connections teacher - 7 December 2026

Level 2 uses teacherLevelTwo.json for the Luna/book/rain passage, pronoun she, result word so and reason word because. The shared GuidedWordTeacher renders the selected word and requests its exact teacher-two:* cue; it has the same pause/resume, replay, reset, mute and reduced-motion behavior as Level 1. No timing estimate advances the child or changes the highlighted word.

The six approved profiles keep their existing settings. Four cues each add 24 MP3s (700,800 bytes, 140.16 seconds total). Full verification passed for 1,958 MP3s; all prior 1,934 records remain unchanged. New clip hashes differ between guides. Generate and verify through scripts/generate-guide-bank.py --full / --verify-full using the existing project Python environment. Family listening to these authored lines remains open.

Private review exports can use npm run preview:web -- --port 8099 --directory dist/qa-six-voices-level-two-dec7. The helper only accepts dist/web or the dedicated dist/qa-six-voices-* names and stays on loopback. The stable 8095 review address was updated only after the separate browser pass, retaining prior bundles and existing browser storage.
