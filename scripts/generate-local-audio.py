"""Generate Kokoro reference speech locally; no speech-service requests."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import time

ROOT = Path(__file__).resolve().parent.parent

def inside(path):
    resolved = (ROOT / path).resolve()
    if not resolved.is_relative_to(ROOT):
        raise ValueError('Path escapes the project.')
    return resolved

def read_json(path):
    return json.loads(inside(path).read_text(encoding='utf-8-sig'))

def digest(path):
    result = hashlib.sha256()
    with inside(path).open('rb') as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b''):
            result.update(block)
    return result.hexdigest()

def write_json(path, value):
    inside(path).write_text(json.dumps(value, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')

def main():
    parser = argparse.ArgumentParser()
    modes = parser.add_mutually_exclusive_group()
    modes.add_argument('--plan', action='store_true')
    modes.add_argument('--samples', action='store_true')
    modes.add_argument('--generate', action='store_true')
    args = parser.parse_args()
    config = read_json('scripts/local-voices.config.json')
    catalog = read_json('scripts/narration-scripts.json')
    banks = config['voices']
    if set(banks) != {'us-male', 'us-female'} or not banks['us-male'].startswith('am_') or not banks['us-female'].startswith('af_'):
        raise ValueError('Configure distinct American English male and female voices.')
    keys = config['auditionKeys'] if args.samples else list(catalog)
    if not args.samples and not args.generate:
        print(json.dumps({'provider': config['provider'], 'model': config['model'], 'locale': config['locale'], 'voices': banks, 'totalClips': len(catalog) * len(banks), 'auditionClips': len(config['auditionKeys']) * len(banks), 'apiKeyRequired': False, 'speechServiceCalls': 0, 'processing': 'Local development computer; only generated audio is bundled.'}, indent=2))
        return
    cache = inside('.cache/tts')
    for variable, folder in {'TMPDIR': 'tmp', 'TEMP': 'tmp', 'TMP': 'tmp', 'XDG_CACHE_HOME': 'cache', 'HF_HOME': 'huggingface', 'NUMBA_CACHE_DIR': 'numba'}.items():
        destination = inside(cache / folder)
        destination.mkdir(parents=True, exist_ok=True)
        os.environ[variable] = str(destination)
    os.environ['HF_HUB_OFFLINE'] = '1'
    os.environ['HF_HUB_DISABLE_TELEMETRY'] = '1'
    os.environ['DO_NOT_TRACK'] = '1'
    import numpy as np
    import onnxruntime as rt
    import soundfile as sf
    from kokoro_onnx import Kokoro

    model = inside('.cache/tts/models/kokoro-v1.0.onnx')
    voices = inside('.cache/tts/models/voices-v1.0.bin')
    downloaded = read_json('.cache/tts/models/manifest.json')
    for file in (model, voices):
        if digest(file) != downloaded['files'][file.name]['sha256']:
            raise RuntimeError(f'Cached model verification failed: {file.name}')
    identity_data = {'scripts': catalog, 'config': config, 'modelFiles': downloaded['files'], 'generatorVersion': 2}
    identity = hashlib.sha256(json.dumps(identity_data, sort_keys=True).encode()).hexdigest()[:16]
    base = inside(f'assets/audio/natural/kokoro-{identity}')
    base.mkdir(parents=True, exist_ok=True)
    manifest_path = inside(base / 'manifest.json')
    manifest = read_json(manifest_path) if manifest_path.exists() else {'provider': 'kokoro-local', 'model': config['model'], 'locale': 'en-US', 'voices': banks, 'speed': config['speed'], 'modelChecksums': {name: details['sha256'] for name, details in downloaded['files'].items()}, 'createdAt': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'files': {}, 'auditionOnly': True}
    previous_base, previous = None, {}
    index = inside('src/data/generatedNarration.ts').read_text(encoding='utf-8')
    active = re.search(r'assets/audio/natural/(kokoro-[a-f0-9]+)/', index)
    if active:
        candidate = inside(f'assets/audio/natural/{active[1]}')
        candidate_manifest = read_json(candidate / 'manifest.json')
        if candidate_manifest.get('speed') == config['speed'] and candidate_manifest.get('voices') == banks and candidate_manifest.get('modelChecksums') == manifest['modelChecksums']:
            previous_base, previous = candidate, candidate_manifest.get('files', {})
    options = rt.SessionOptions()
    options.intra_op_num_threads = min(4, os.cpu_count() or 1)
    options.inter_op_num_threads = 1
    session = rt.InferenceSession(str(model), sess_options=options, providers=['CPUExecutionProvider'])
    engine = Kokoro.from_session(session, str(voices))
    available = set(engine.voices.files)
    if any(voice not in available for voice in banks.values()):
        raise ValueError('A configured voice was not found in the local model.')
    print(f'Generating {len(keys) * len(banks)} clips on this computer using {options.intra_op_num_threads} CPU threads.', flush=True)
    started = time.monotonic()
    for bank, voice in banks.items():
        inside(base / bank).mkdir(parents=True, exist_ok=True)
        for key in keys:
            if not re.fullmatch('[a-z0-9-]+', key) or not isinstance(catalog[key], str):
                raise ValueError('Invalid narration entry.')
            filename = f'{bank}/{key}.wav'
            target = inside(base / filename)
            old = manifest['files'].get(filename)
            if target.exists() and old and digest(target) == old['audioHash']:
                print(f'Reusing {filename}', flush=True)
                continue
            previous_record = previous.get(filename)
            text_hash = hashlib.sha256(catalog[key].encode()).hexdigest()
            if previous_base and previous_record and previous_record.get('voice') == voice and previous_record.get('textHash') == text_hash:
                previous_file = inside(previous_base / filename)
                if previous_file.exists() and digest(previous_file) == previous_record['audioHash']:
                    shutil.copyfile(previous_file, inside(target))
                    manifest['files'][filename] = previous_record
                    write_json(manifest_path, manifest)
                    print(f'Copied verified {filename}', flush=True)
                    continue
            text = catalog[key].strip()
            # Sentence punctuation helps the model close a one-word prompt.
            if text[-1] not in '.!?':
                text += '.'
            samples, sample_rate = engine.create(text, voice=voice, speed=config['speed'], lang='en-us')
            if not len(samples) or not np.isfinite(samples).all():
                raise RuntimeError(f'{filename}: empty or nonfinite audio.')
            peak = float(np.max(np.abs(samples)))
            if peak < 0.001:
                raise RuntimeError(f'{filename}: output is effectively silent.')
            # Keep headroom and preserve the voice's natural pitch and timing.
            samples = samples * min(1.0, 0.94 / peak)
            samples = np.pad(samples, (int(sample_rate * 0.06), int(sample_rate * 0.12)))
            duration = len(samples) / sample_rate
            if not 0.2 <= duration <= 90:
                raise RuntimeError(f'{filename}: unexpected duration {duration:.2f}s.')
            temporary = inside(target.with_suffix('.tmp.wav'))
            sf.write(str(temporary), samples, sample_rate, subtype='PCM_16')
            info = sf.info(str(temporary))
            if info.samplerate != 24000 or info.channels != 1:
                raise RuntimeError(f'{filename}: unexpected audio format.')
            inside(temporary).replace(inside(target))
            manifest['files'][filename] = {'audioHash': digest(target), 'textHash': hashlib.sha256(catalog[key].encode()).hexdigest(), 'seconds': round(duration, 3), 'bytes': target.stat().st_size, 'voice': voice, 'sampleRate': sample_rate}
            write_json(manifest_path, manifest)
            print(f'Saved {filename} ({duration:.1f}s)', flush=True)
    if args.samples:
        print(f'Audition saved in {base.relative_to(ROOT)}. App narration has not changed.', flush=True)
        return
    for bank in banks:
        for key in catalog:
            filename = f'{bank}/{key}.wav'
            if digest(base / filename) != manifest['files'].get(filename, {}).get('audioHash'):
                raise RuntimeError('Pack validation failed; app narration has not changed.')
    manifest['auditionOnly'] = False
    manifest['totalSeconds'] = round(sum(record['seconds'] for record in manifest['files'].values()), 3)
    manifest['generationSeconds'] = round(time.monotonic() - started, 3)
    write_json(manifest_path, manifest)
    lines = ['// Generated by scripts/generate-local-audio.py.', "import type { AudioSource } from 'expo-audio';", "import type { AudioKey } from './content';", "import type { NarratorId } from './voiceProfiles';", 'export const naturalNarration: Record<NarratorId, Partial<Record<AudioKey, AudioSource>>> = {']
    for bank in banks:
        lines.append(f"  '{bank}': {{")
        for key in catalog:
            lines.append(f"    '{key}': require('../../assets/audio/natural/kokoro-{identity}/{bank}/{key}.wav'),")
        lines.append('  },')
    lines += ['};', 'export const naturalNarrationReady = true;', "export const naturalNarrationProvider = 'kokoro-local';", '']
    temporary = inside('.cache/tts/generatedNarration.tmp')
    temporary.write_text('\n'.join(lines), encoding='utf-8')
    inside(temporary).replace(inside('src/data/generatedNarration.ts'))
    print(f'Activated complete local male/female pack ({len(manifest["files"])} clips). No API key or speech-service request was used.', flush=True)

if __name__ == '__main__':
    main()
