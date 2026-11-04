"""Fetch the pinned Kokoro ONNX release into the project's ignored cache."""
import hashlib
import json
from pathlib import Path
import urllib.request

ROOT = Path(__file__).resolve().parent.parent
DESTINATION = ROOT / '.cache' / 'tts' / 'models'
RELEASE = 'https://api.github.com/repos/thewh1teagle/kokoro-onnx/releases/tags/model-files-v1.1'
NAMES = ('kokoro-v1.0.onnx', 'voices-v1.0.bin')

def inside(path):
    resolved = path.resolve()
    if not resolved.is_relative_to(ROOT):
        raise ValueError('Path escapes the project.')
    return resolved

def request(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'AA-Learning-local-voice-setup'}), timeout=60)

def sha(path):
    result = hashlib.sha256()
    with inside(path).open('rb') as source:
        for block in iter(lambda: source.read(1024 * 1024), b''):
            result.update(block)
    return result.hexdigest()

def main():
    inside(DESTINATION).mkdir(parents=True, exist_ok=True)
    with request(RELEASE) as response:
        release = json.load(response)
    assets = {asset['name']: asset for asset in release['assets'] if asset['name'] in NAMES}
    if set(assets) != set(NAMES):
        raise RuntimeError('The pinned release does not contain the expected model files.')
    manifest = {'release': RELEASE, 'tag': release['tag_name'], 'files': {}}
    for name in NAMES:
        asset = assets[name]
        target = inside(DESTINATION / name)
        expected = (asset.get('digest') or '').removeprefix('sha256:')
        valid = target.exists() and target.stat().st_size == asset['size']
        if valid and expected:
            valid = sha(target) == expected
        if not valid:
            temporary = inside(DESTINATION / (name + '.part'))
            print(f'Downloading {name} ({asset["size"] / 1024**2:.1f} MiB)', flush=True)
            size = 0
            last_report = 0
            with request(asset['browser_download_url']) as response, temporary.open('wb') as output:
                while block := response.read(1024 * 1024):
                    output.write(block)
                    size += len(block)
                    if size - last_report >= 32 * 1024**2:
                        print(f'  {size / 1024**2:.0f} MiB downloaded', flush=True)
                        last_report = size
            if size != asset['size']:
                raise RuntimeError(f'{name}: download size did not match release metadata.')
            if expected and sha(temporary) != expected:
                raise RuntimeError(f'{name}: checksum did not match release metadata.')
            inside(temporary).replace(inside(target))
        actual = sha(target)
        manifest['files'][name] = {'bytes': target.stat().st_size, 'sha256': actual, 'releaseDigestVerified': bool(expected), 'url': asset['browser_download_url']}
        print(f'Verified {name}: {actual[:16]}...', flush=True)
    inside(DESTINATION / 'manifest.json').write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf-8')
    print('Local model ready; no speech or child data was sent to a service.', flush=True)

if __name__ == '__main__':
    main()
