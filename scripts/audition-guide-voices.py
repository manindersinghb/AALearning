"""Build a private, offline same-line comparison. No app assets are changed."""
from pathlib import Path
import hashlib
import html
import json
import os
import wave

ROOT = Path(__file__).resolve().parent.parent
def inside(name):
    path = (ROOT / name).resolve()
    if not path.is_relative_to(ROOT):
        raise ValueError("Path escapes the project.")
    return path

def digest(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()

def main():
    for variable, name in {"TEMP":"tmp", "TMP":"tmp", "TMPDIR":"tmp", "XDG_CACHE_HOME":"cache", "HF_HOME":"huggingface", "NUMBA_CACHE_DIR":"numba"}.items():
        path = inside(".cache/tts/" + name)
        path.mkdir(parents=True, exist_ok=True)
        os.environ[variable] = str(path)
    os.environ.update(HF_HUB_OFFLINE="1", HF_HUB_DISABLE_TELEMETRY="1", DO_NOT_TRACK="1")
    import numpy as np
    import onnxruntime as ort
    import soundfile as sf
    from kokoro_onnx import Kokoro

    model_dir = inside(".cache/tts/models")
    model = inside(model_dir / "kokoro-v1.0.onnx")
    voices = inside(model_dir / "voices-v1.0.bin")
    manifest = json.loads(inside(model_dir / "manifest.json").read_text(encoding="utf-8-sig"))
    for path in (model, voices):
        if digest(path) != manifest["files"][path.name]["sha256"]:
            raise RuntimeError("Cached model verification failed.")
    options = ort.SessionOptions()
    options.intra_op_num_threads = min(4, os.cpu_count() or 1)
    options.inter_op_num_threads = 1
    engine = Kokoro.from_session(ort.InferenceSession(str(model), sess_options=options, providers=["CPUExecutionProvider"]), str(voices))
    config = json.loads(inside("src/data/tutorLesson.json").read_text(encoding="utf-8-sig"))["guides"]
    names = {"pip":"Pip", "labrador":"Sunny", "chase":"Chase", "doraemon":"Doraemon", "princess":"Princess", "kpop":"K-pop"}
    candidates = {key: config[key]["voice"] for key in names}
    if len(set(candidates.values())) != 6 or not all(v.startswith(("am_", "af_")) and v in engine.voices.files for v in candidates.values()):
        raise ValueError("The audition needs six distinct, available US English candidates.")
    out = inside("dist/voice-review")
    out.mkdir(parents=True, exist_ok=True)
    line = "Mia rolls the red ball. It rolls past the little box."
    records = {}
    for key, voice in candidates.items():
        samples, rate = engine.create(line, voice=voice, speed=0.92, lang="en-us")
        peak = float(np.abs(samples).max())
        rms = float(np.sqrt(np.mean(samples ** 2)))
        seconds = len(samples) / rate
        if rate != 24000 or not np.isfinite(samples).all() or peak < 0.02 or rms < 0.002 or not 1 <= seconds <= 16:
            raise RuntimeError(f"Invalid audition clip: {key}")
        target = inside(out / (key + ".wav"))
        temp = inside(out / (key + ".tmp.wav"))
        sf.write(str(temp), samples * min(1.0, 0.9 / peak), rate, subtype="PCM_16")
        with wave.open(str(temp), "rb") as f:
            if (f.getnchannels(), f.getsampwidth(), f.getframerate()) != (1, 2, 24000):
                raise RuntimeError(f"Unexpected WAV format: {key}")
        temp.replace(target)
        records[key] = {"display_name": names[key], "voice": voice, "seconds": round(seconds, 2), "sha256": digest(target)}
        print(f"{names[key]}: {seconds:.1f} seconds", flush=True)
    if len({r["sha256"] for r in records.values()}) != 6:
        raise RuntimeError("Audio samples are not distinct.")
    def card(key, name):
        return f'<article><h2>{html.escape(name)}</h2><audio aria-label="{html.escape(name)} voice sample" controls preload="none" src="{key}.wav"></audio></article>'
    page = """<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>AA Learning · Guide voice samples</title><style>body{font:17px system-ui;color:#233e38;background:#fbf7ee;margin:24px auto;padding:0 20px;max-width:850px}article{padding:16px;background:white;border-radius:16px;border:1px solid #d3e1d7}main{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr))}h2{font-size:1.1rem;margin-top:0}audio{max-width:100%}blockquote{margin:14px 0;padding:12px 16px;background:#edf4ef;border-radius:10px}</style><h1>Meet the six guide voices</h1><p>Original synthetic voice candidates, all reading the same line in American English. Listen for warmth, pace, and whether each guide sounds like a different person.</p><blockquote>""" + html.escape(line) + "</blockquote><main>" + "".join(card(key, name) for key,name in names.items()) + "</main></html>"
    inside(out / "index.html").write_text(page, encoding="utf-8")
    inside(out / "manifest.json").write_text(json.dumps({"locale":"en-US","line":line,"clips":records}, indent=2) + "\n", encoding="utf-8")
    print("Six unique WAVs checked; private audition ready.", flush=True)

if __name__ == "__main__":
    main()
