# Natural US English narration — 29 October 2026

The user found the current voice robotic and requested male narration for male characters and female narration for female characters. This supersedes the earlier single-narrator decision. Clear General American English, age-appropriate delivery and bundled offline playback remain required.

## Current state

The user selected Michael (am_michael) for male guides and Heart (af_heart) for female guides at speed 0.82. The expanded local pack is kokoro-334d8d91cff9ea14: 278 authored scripts in each bank, 556 WAV files in total, 3117.02 seconds and 142.71 MiB. Model weights remain in the ignored development cache. Only generated audio is referenced by the app.

All files passed hashes, 24 kHz mono PCM-16 format, non-silence and clipping checks; every male/female pair differs. The selected voices were accepted by the user after samples; the new curriculum still needs individual pronunciation/listening review. Technical checks do not establish pronunciation accuracy. Earlier packs and Windows Zira assets remain available for rollback.

Run npm run curriculum:sync after changing src/data/curriculum.ts, then npm run voices:local -- --generate. Generation reuses unchanged, verified clips by text, voice, pace and model checksums, and activates a complete content-addressed pack atomically. Restart the local web preview with --clear after adding a new pack so Metro rescans its folders. No child data, recordings, provider account or speech-service request is involved.

## Research and recommendation

Before the local route was selected, the hosted candidate was **ElevenLabs `eleven_v4`**, using American English voices selected for educational narration. Its current documentation places v4 in the high-fidelity content/narration category, and pronunciation dictionaries support IPA/CMU phonemes. This remains an optional audition candidate, not a completed head-to-head listening comparison or a claim of validation for children's learning.

- [ElevenLabs models](https://elevenlabs.io/docs/overview/models)
- [Pronunciation dictionaries](https://elevenlabs.io/docs/eleven-api/guides/how-to/text-to-speech/pronunciation-dictionaries)
- [Voice filters: language, accent, gender and educational category](https://elevenlabs.io/docs/eleven-creative/voices/voice-library)

**Azure Speech DragonHD** is another candidate. Its documented US voices include Andrew (male) and Ava (female), with phoneme and break controls in DragonHD. The Omni variant has different SSML support; do not assume these controls are identical across models. [Microsoft HD voice documentation](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/high-definition-voices)

OpenAI's older Speech API models (`tts-1`, `tts-1-hd`, `gpt-4o-mini-tts`) are deprecated for removal on 6 January 2027. Its documented replacement uses the Realtime API. Do not start a new integration against that older endpoint. [Official OpenAI deprecations](https://developers.openai.com/api/docs/deprecations)

## Character assignments

| Guide | Narration profile |
| --- | --- |
| Chase | Male, US English |
| Doraemon | Male, US English |
| Princess Luna | Female, US English |
| Nova, K-pop guide | Female, US English |
| Sunny, original Labrador | Male, US English; explicit creative default |
| Pip, original star | Male, US English; explicit creative default |

Original characters' defaults can be changed without changing their illustrations. Voices should sound like warm adult learning companions, not impressions of franchise actors or performers. Two initial voice banks cover six guides and keep lesson delivery consistent.

## Prepared workflow

- `src/data/voiceProfiles.ts` assigns a bank to every guide. `AudioProvider` selects it for listening prompts and stops playback on narrator/profile changes.
- `src/data/generatedNarration.ts` now activates the complete local pack. The parent area identifies generated US English narration and explains guide-based male/female voices.
- `scripts/narration-scripts.json` contains the 53 authored scripts. `scripts/voices.config.json` records the model, US locale, delivery brief and audition selection.
- `node scripts/generate-natural-audio.mjs --plan` reports work with no API request. `--samples` produces eight audition clips without changing app audio. `--generate` verifies both complete banks before writing the static asset index.
- Packs are identified by their scripts, model, settings and voice IDs. Completed clips can be reused when resuming a pack, and edits create a separate pack folder.
- Only authored lesson text is sent to the provider during development. Child profiles, microphone recordings and API keys never enter generated source or audio requests. There are no runtime speech-service calls in child mode.

## Accepted voice checkpoint and next review

Listen to the local male and female examples in the app. Check clear vowels, final consonants, sentence stress, pace, accent consistency and missing/repeated words, especially single-word prompts. Technical checks passed for all 106 files: hashes, 24 kHz mono PCM-16 format, non-silence, unclipped levels and distinct male/female recordings. TypeScript, all 22 tests, and web/Android JavaScript exports pass. Technical checks do not establish pronunciation accuracy or subjective naturalness.

No provider account is required for the selected local workflow. If later choosing the optional ElevenLabs route, configure its API key and selected voice IDs in the local process environment, never in `EXPO_PUBLIC_*`, committed files or chat. No hosted speech generation requests or charges have been made.
