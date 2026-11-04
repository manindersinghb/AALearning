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
