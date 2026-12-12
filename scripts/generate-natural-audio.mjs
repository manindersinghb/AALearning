import { createHash } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { projectPath, root } from './check-boundary.mjs';

const readJson = async path => JSON.parse((await readFile(projectPath(path), 'utf8')).replace(/^\uFEFF/, ''));
const digest = value => createHash('sha256').update(value).digest('hex');
const config = await readJson('scripts/voices.config.json');
const scripts = await readJson('scripts/narration-scripts.json');
const arguments_ = new Set(process.argv.slice(2));
if ([...arguments_].some(arg => !['--plan', '--samples', '--generate'].includes(arg)) || arguments_.size > 1) throw new Error('Choose --plan, --samples or --generate. Default is --plan; it makes no API calls.');
const mode = [...arguments_][0] ?? '--plan';
const banks = Object.keys(config.voiceIdEnvironment);
const selectedKeys = mode === '--samples' ? config.auditionKeys : Object.keys(scripts);
const voices = Object.fromEntries(banks.map(bank => [bank, process.env[config.voiceIdEnvironment[bank]]]));
const characters = selectedKeys.reduce((total, key) => total + scripts[key].length, 0) * banks.length;
const settings = { model: config.model, locale: config.locale, format: config.outputFormat, settings: config.voiceSettings, dictionaries: config.pronunciationDictionaryLocators };
if (mode === '--plan') {
  console.log(JSON.stringify({ provider: config.provider, model: config.model, locale: config.locale, voiceBanks: banks, scriptsPerVoice: selectedKeys.length, totalClips: selectedKeys.length * banks.length, totalTextCharacters: characters, auditionClips: config.auditionKeys.length * banks.length, credentialsConfigured: !!process.env.ELEVENLABS_API_KEY, voiceIdsConfigured: banks.every(bank => !!voices[bank]), apiCallsMade: 0, activation: 'Only a fully generated pack replaces the prototype.' }, null, 2));
  process.exit(0);
}
if (!process.env.ELEVENLABS_API_KEY) throw new Error('ELEVENLABS_API_KEY is not configured. Set it in the local process environment; never put it in the app bundle or paste it in chat.');
if (banks.some(bank => !voices[bank] || !/^[A-Za-z0-9_-]{5,100}$/.test(voices[bank]))) throw new Error('Set ELEVENLABS_VOICE_MALE_ID and ELEVENLABS_VOICE_FEMALE_ID to the American English voices selected after auditioning.');
if (voices['us-male'] === voices['us-female']) throw new Error('Choose distinct male and female narrator voices.');
if (config.provider !== 'elevenlabs' || config.locale !== 'en-US' || !/^eleven_[a-z0-9_]+$/.test(config.model)) throw new Error('Review the narrator provider/model configuration.');

// A new script, voice or model creates a different pack. Resume never reuses
// a recording generated with different input, and never alters child data.
const identity = digest(JSON.stringify({ scripts, settings, voices })).slice(0, 16);
const base = projectPath(`assets/audio/natural/${identity}`);
await mkdir(base, { recursive: true });
const manifestPath = projectPath(join(base, 'manifest.json'));
let manifest;
try { manifest = JSON.parse(await readFile(manifestPath, 'utf8')); }
catch (error) { if (error.code !== 'ENOENT') throw error; }
manifest ??= { provider: config.provider, ...settings, voices, createdAt: new Date().toISOString(), files: {}, auditionOnly: true };
console.log(`Preparing ${selectedKeys.length * banks.length} ${mode === '--samples' ? 'audition' : 'lesson'} clips; only authored lesson text is sent. Provider usage may consume account credits.`);
for (const bank of banks) {
  await mkdir(projectPath(join(base, bank)), { recursive: true });
  for (const key of selectedKeys) {
    if (!/^[a-z0-9-]+$/.test(key) || typeof scripts[key] !== 'string') throw new Error('Invalid narration catalog entry.');
    const filename = `${bank}/${key}.mp3`;
    const destination = projectPath(join(base, filename));
    const textHash = digest(scripts[key]);
    if (manifest.files[filename]?.textHash === textHash) {
      try { if (digest(await readFile(destination)) === manifest.files[filename].audioHash) { console.log(`Reusing ${filename}`); continue; } }
      catch (error) { if (error.code !== 'ENOENT') throw error; }
    }
    const payload = { text: scripts[key], model_id: config.model, language_code: 'en', voice_settings: config.voiceSettings, ...(config.pronunciationDictionaryLocators.length ? { pronunciation_dictionary_locators: config.pronunciationDictionaryLocators } : {}) };
    const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voices[bank])}?output_format=${encodeURIComponent(config.outputFormat)}`, {
      method: 'POST', headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload), signal: AbortSignal.timeout(90000), redirect: 'error',
    });
    if (!response.ok) throw new Error(`Speech generation returned HTTP ${response.status}. Check account access, model/voice availability and credits; completed clips are preserved for resume.`);
    const bytes = Buffer.from(await response.arrayBuffer());
    const mp3 = bytes.subarray(0, 3).toString() === 'ID3' || (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0);
    if (bytes.length < 128 || !mp3) throw new Error('The speech service did not return a valid MP3. The current app audio was not replaced.');
    await writeFile(projectPath(destination), bytes);
    manifest.files[filename] = { textHash, audioHash: digest(bytes), bytes: bytes.length };
    await writeFile(projectPath(manifestPath), JSON.stringify(manifest, null, 2) + '\n');
    console.log(`Saved ${filename}`);
  }
}
if (mode === '--samples') {
  console.log(`Audition clips saved in ${relative(root, base)}. App audio has not changed. Listen for accent, pace, pronunciation and artifacts before choosing the final voices.`);
  process.exit(0);
}
// Activate only once every clip for both narrators matches its recorded hash.
for (const bank of banks) for (const key of Object.keys(scripts)) {
  const filename = `${bank}/${key}.mp3`;
  const bytes = await readFile(projectPath(join(base, filename)));
  if (digest(bytes) !== manifest.files[filename]?.audioHash) throw new Error('Voice pack verification failed. Prototype audio remains active.');
}
manifest.auditionOnly = false;
await writeFile(projectPath(manifestPath), JSON.stringify(manifest, null, 2) + '\n');
const index = [
  '// Generated by scripts/generate-natural-audio.mjs. Do not hand-edit.',
  "import type { AudioSource } from 'expo-audio';", "import type { AudioKey } from './content';", "import type { NarratorId } from './voiceProfiles';",
  'export const naturalNarration: Record<NarratorId, Partial<Record<AudioKey, AudioSource>>> = {',
  ...banks.flatMap(bank => [`  '${bank}': {`, ...Object.keys(scripts).map(key => `    '${key}': require('../../assets/audio/natural/${identity}/${bank}/${key}.mp3'),`), '  },']),
  '};', 'export const naturalNarrationReady = true;', '',
].join('\n');
const temporaryIndex = projectPath(`.cache/narration-index-${identity}.tmp`);
await mkdir(projectPath('.cache'), { recursive: true });
await writeFile(temporaryIndex, index);
await rename(projectPath(temporaryIndex), projectPath('src/data/generatedNarration.ts'));
console.log('Complete male and female voice packs activated. Reload the app to load the bundled assets.');
