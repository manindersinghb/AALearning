"""Check the generated voice files; this does not judge pronunciation."""
import json
from pathlib import Path
import hashlib
import re
import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parent.parent
index = (ROOT / 'src/data/generatedNarration.ts').read_text(encoding='utf-8')
match = re.search(r'assets/audio/natural/(kokoro-[a-f0-9]+)/', index)
if not match or 'naturalNarrationReady = true' not in index:
    raise RuntimeError('No complete local voice pack is active.')
base = (ROOT / 'assets/audio/natural' / match[1]).resolve()
if not base.is_relative_to(ROOT):
    raise RuntimeError('Voice path escapes the project.')
manifest = json.loads((base / 'manifest.json').read_text(encoding='utf-8'))
catalog = json.loads((ROOT / 'scripts/narration-scripts.json').read_text(encoding='utf-8-sig'))
seconds = 0
size = 0
maximum_peak = 0
minimum_rms = 1
for bank in ('us-male', 'us-female'):
    for key in catalog:
        relative = f'{bank}/{key}.wav'
        path = (base / relative).resolve()
        if not path.is_relative_to(ROOT):
            raise RuntimeError('Voice file escapes the project.')
        record = manifest['files'][relative]
        if hashlib.sha256(path.read_bytes()).hexdigest() != record['audioHash']:
            raise RuntimeError(f'Hash mismatch: {relative}')
        samples, rate = sf.read(str(path), dtype='float32')
        info = sf.info(str(path))
        peak = float(np.abs(samples).max())
        rms = float(np.sqrt(np.mean(samples ** 2)))
        if rate != 24000 or info.channels != 1 or info.subtype != 'PCM_16' or not np.isfinite(samples).all() or peak >= 0.999 or rms < 0.002:
            raise RuntimeError(f'Audio format/level check failed: {relative}')
        maximum_peak = max(maximum_peak, peak)
        minimum_rms = min(minimum_rms, rms)
        seconds += info.duration
        size += path.stat().st_size
for key in catalog:
    if manifest['files'][f'us-male/{key}.wav']['audioHash'] == manifest['files'][f'us-female/{key}.wav']['audioHash']:
        raise RuntimeError(f'Male and female files are identical: {key}')
print(json.dumps({'pack': match[1], 'clipsChecked': len(catalog) * 2, 'voices': manifest['voices'], 'sampleRate': 24000, 'channels': 1, 'format': 'PCM_16 WAV', 'totalSeconds': round(seconds, 2), 'megabytes': round(size / 1024**2, 2), 'maximumPeak': round(maximum_peak, 4), 'minimumRms': round(minimum_rms, 4), 'allHashesMatch': True, 'allVoicePairsDistinct': True, 'pronunciationAndNaturalness': 'Listening review required'}, indent=2))
