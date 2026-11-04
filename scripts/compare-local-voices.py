"""Create listening options without changing the app's accepted voice pack."""
import hashlib
import json
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TEXT = "Hello, little explorer! Let's learn together. I see a red apple. Can you help me, please?"
VOICES = (
    ('male-fenrir', 'am_fenrir', 'Fenrir', 'male', True),
    ('male-michael', 'am_michael', 'Michael', 'male', False),
    ('male-puck', 'am_puck', 'Puck', 'male', False),
    ('female-heart', 'af_heart', 'Heart', 'female', True),
    ('female-bella', 'af_bella', 'Bella', 'female', False),
    ('female-nicole', 'af_nicole', 'Nicole', 'female', False),
)

def inside(path):
    result = (ROOT / path).resolve()
    if not result.is_relative_to(ROOT):
        raise ValueError('Path escapes project.')
    return result

def sha(path):
    result = hashlib.sha256()
    with inside(path).open('rb') as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b''):
            result.update(block)
    return result.hexdigest()

def main():
    config = json.loads(inside('scripts/local-voices.config.json').read_text(encoding='utf-8-sig'))
    source = json.loads(inside('.cache/tts/models/manifest.json').read_text(encoding='utf-8'))
    active_index = inside('src/data/generatedNarration.ts')
    active_hash = sha(active_index)
    settings = {'text': TEXT, 'speed': config['speed'], 'locale': 'en-US', 'voices': VOICES, 'modelFiles': source['files']}
    identity = hashlib.sha256(json.dumps(settings, sort_keys=True).encode()).hexdigest()[:12]
    output = inside(f'assets/audio/auditions/us-voice-options-{identity}')
    output.mkdir(parents=True, exist_ok=True)
    for variable, folder in {'TEMP': 'tmp', 'TMP': 'tmp', 'TMPDIR': 'tmp', 'XDG_CACHE_HOME': 'cache', 'HF_HOME': 'huggingface'}.items():
        path = inside(f'.cache/tts/{folder}')
        path.mkdir(parents=True, exist_ok=True)
        os.environ[variable] = str(path)
    os.environ['HF_HUB_OFFLINE'] = '1'
    os.environ['DO_NOT_TRACK'] = '1'
    import numpy as np
    import onnxruntime as rt
    import soundfile as sf
    from kokoro_onnx import Kokoro

    model = inside('.cache/tts/models/kokoro-v1.0.onnx')
    voice_file = inside('.cache/tts/models/voices-v1.0.bin')
    for path in (model, voice_file):
        if sha(path) != source['files'][path.name]['sha256']:
            raise RuntimeError('Model integrity check failed.')
    options = rt.SessionOptions()
    options.intra_op_num_threads = min(4, os.cpu_count() or 1)
    options.inter_op_num_threads = 1
    engine = Kokoro.from_session(rt.InferenceSession(str(model), sess_options=options, providers=['CPUExecutionProvider']), str(voice_file))
    manifest = {'provider': 'kokoro-local', 'text': TEXT, 'speed': config['speed'], 'locale': 'en-US', 'appVoicePackChanged': False, 'samples': []}
    for filename, voice, name, gender, current in VOICES:
        samples, rate = engine.create(TEXT, voice=voice, speed=config['speed'], lang='en-us')
        if not len(samples) or not np.isfinite(samples).all():
            raise RuntimeError(f'Invalid speech output for {voice}')
        peak = float(np.abs(samples).max())
        if peak < 0.001:
            raise RuntimeError(f'Silent speech output for {voice}')
        samples *= min(1.0, 0.94 / peak)
        samples = np.pad(samples, (int(rate * 0.06), int(rate * 0.12)))
        target = inside(output / f'{filename}.wav')
        sf.write(str(target), samples, rate, subtype='PCM_16')
        decoded, actual_rate = sf.read(str(target), dtype='float32')
        if actual_rate != 24000 or np.max(np.abs(decoded)) >= 0.999 or np.sqrt(np.mean(decoded ** 2)) < 0.002:
            raise RuntimeError(f'Audio validation failed for {voice}')
        duration = len(decoded) / actual_rate
        manifest['samples'].append({'name': name, 'voiceId': voice, 'gender': gender, 'currentVoice': current, 'file': target.name, 'seconds': round(duration, 2), 'sha256': sha(target)})
        print(f'Created {name} ({gender}, {duration:.1f}s): {target.relative_to(ROOT)}', flush=True)
    if sha(active_index) != active_hash:
        raise RuntimeError('The active narration index changed during comparison generation.')
    inside(output / 'manifest.json').write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf-8')
    print('Six listening options ready. Accepted app voices are unchanged.', flush=True)

if __name__ == '__main__':
    main()
