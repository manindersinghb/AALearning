"""Build standalone offline guide narration. A pilot never replaces a full index."""
from __future__ import annotations

import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import tempfile
from reading_catalog import reading_catalog
from reading_extension_catalog import reading_extension_catalog
from print_first_words_catalog import print_first_words_catalog
from reading_scenes_catalog import reading_scenes_catalog
from conversation_practice_catalog import conversation_practice_catalog
from conversation_repair_catalog import conversation_repair_catalog
from story_studio_catalog import story_studio_catalog
from reading_next_catalog import reading_next_catalog
from sentence_details_catalog import sentence_details_catalog
from reading_short_u_catalog import reading_short_u_catalog
from sentence_compare_catalog import sentence_compare_catalog
from reading_consonants_catalog import reading_consonants_catalog

ROOT = Path(__file__).resolve().parent.parent
PACK = ROOT / "assets/audio/guide-bank"
INDEX = ROOT / "src/data/generatedGuideBank.ts"
GUIDES = ("pip", "labrador", "chase", "doraemon", "princess", "kpop")
SPEED = 0.92
RATE = 24_000
LOCALE = "en-us"
CODEC = {"format": "MP3", "bitrate_mode": "CONSTANT", "compression_level": 0.8}
PILOT_CUE = "pilot:approved-line"
PILOT_LINE = "Mia rolls the red ball. It rolls past the little box."
SCHEMA = 1


def guarded(path: Path) -> Path:
    if not path.is_relative_to(ROOT) or ".." in path.parts:
        raise ValueError("Path is not in the project.")
    for entry in (*reversed(path.parents), path):
        if entry.is_relative_to(ROOT) and (entry.is_symlink() or entry.is_junction()):
            raise ValueError(f"Refusing symlink or junction: {entry}")
    if not path.resolve().is_relative_to(ROOT):
        raise ValueError("Resolved path is not in the project.")
    return path


def output(path: Path) -> Path:
    path = guarded(path)
    if path != INDEX and not path.is_relative_to(PACK):
        raise ValueError("Not an owned output path.")
    return path


def read_json(path: Path):
    return json.loads(guarded(path).read_text(encoding="utf-8-sig"))


def digest(path: Path) -> str:
    with guarded(path).open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def json_bytes(value) -> bytes:
    return (json.dumps(value, ensure_ascii=False, sort_keys=True, indent=2) + "\n").encode("utf-8")


def atomic_bytes(path: Path, payload: bytes) -> None:
    path = output(path)
    if path.is_file() and path.read_bytes() == payload:
        return
    directory = output(PACK / ".staging")
    with tempfile.NamedTemporaryFile(dir=directory, prefix="write-", delete=False) as file:
        temp = Path(file.name)
        file.write(payload)
        file.flush()
        os.fsync(file.fileno())
    try:
        temp.replace(path)
    finally:
        temp.unlink(missing_ok=True)


def add(catalog: dict[str, str], cue: str, line: str) -> None:
    if not re.fullmatch(r"[a-z0-9][a-z0-9:-]*", cue) or cue in catalog:
        raise ValueError(f"Invalid or duplicate cue: {cue}")
    if not isinstance(line, str) or not line.strip():
        raise ValueError(f"Empty narration: {cue}")
    catalog[cue] = line


def retelling_catalog(data, scene_ids: list[str]) -> dict[str, str]:
    expected_keys = {"id", "minimumAge", "title", "displayOrder", "sequence", "intro", "prompts", "cards", "hints", "ready", "finish", "why"}
    if not isinstance(data, dict) or set(data) != expected_keys:
        raise ValueError("Retelling data has missing or unexpected fields.")
    if data["id"] != "mia-picnic-retelling" or data["minimumAge"] != 5:
        raise ValueError("Retelling identity or age boundary differs from the approved activity.")
    if not isinstance(data["title"], str) or not data["title"].strip():
        raise ValueError("Retelling title must be nonempty.")
    if scene_ids != ["bench", "ask", "help"] or data["sequence"] != scene_ids:
        raise ValueError("Retelling sequence does not match the picnic story.")
    display = data["displayOrder"]
    if not isinstance(display, list) or not all(isinstance(item, str) for item in display) or sorted(display) != sorted(scene_ids) or display == scene_ids:
        raise ValueError("Retelling choices must contain each scene once in a mixed order.")
    catalog = {}

    def record(item, cue: str, fields: set[str]) -> None:
        if not isinstance(item, dict) or set(item) != fields or item.get("cue") != cue:
            raise ValueError(f"Retelling record does not match its cue contract: {cue}")
        if any(not isinstance(item[field], str) or not item[field].strip() for field in fields):
            raise ValueError(f"Retelling record contains an empty or non-text field: {cue}")
        add(catalog, cue, item["text"])

    for name in ("intro", "ready", "finish"):
        record(data[name], f"retell:{name}", {"cue", "text"})
    prompts = data["prompts"]
    if not isinstance(prompts, list) or len(prompts) != 3:
        raise ValueError("Retelling needs exactly three sequence prompts.")
    for item, name in zip(prompts, ("first", "next", "last"), strict=True):
        record(item, f"retell:{name}", {"label", "cue", "text"})
        if item["label"] != name.title():
            raise ValueError("Retelling prompt labels do not match their order.")
    cards = data["cards"]
    if not isinstance(cards, list) or len(cards) != len(scene_ids):
        raise ValueError("Retelling needs one picture card per story scene.")
    for item, scene in zip(cards, scene_ids, strict=True):
        record(item, f"retell:{scene}", {"id", "picture", "title", "description", "cue", "text"})
        if item["id"] != scene or item["picture"] != scene:
            raise ValueError("Retelling picture cards do not match their story scenes.")
    hints = data["hints"]
    if not isinstance(hints, list) or len(hints) != 2:
        raise ValueError("Retelling needs first- and next-position hints.")
    for item, name in zip(hints, ("first-hint", "next-hint"), strict=True):
        record(item, f"retell:{name}", {"cue", "text"})
    why = data["why"]
    if not isinstance(why, dict) or set(why) != {"question", "choices"}:
        raise ValueError("The Why question has missing or unexpected fields.")
    record(why["question"], "retell:why-question", {"cue", "text"})
    choices = why["choices"]
    if not isinstance(choices, list) or len(choices) != 2:
        raise ValueError("The Why question needs the earlier ball event and the dropped cup reason.")
    by_scene = {item["id"]: item for item in cards}
    expected_choices = (("ball", "bench", False, "hint"), ("cup", "help", True, "correct"))
    for choice, (name, picture, correct, feedback) in zip(choices, expected_choices, strict=True):
        if not isinstance(choice, dict) or set(choice) != {"id", "picture", "description", "cue", "text", "correct", "feedback"}:
            raise ValueError("A Why choice has missing or unexpected fields.")
        if choice["id"] != name or choice["picture"] != picture or choice["correct"] is not correct:
            raise ValueError("A Why choice does not match its scene or reason contract.")
        if choice["description"] != by_scene[picture]["description"]:
            raise ValueError("A Why choice description does not match its picture card.")
        record({"cue": choice["cue"], "text": choice["text"]}, f"retell:why-{name}", {"cue", "text"})
        record(choice["feedback"], f"retell:why-{name}-{feedback}", {"cue", "text"})
    if len(catalog) != 16:
        raise ValueError("Retelling and its Why question must provide sixteen distinct authored cues.")
    return catalog


def workshop_catalog(data) -> dict[str, str]:
    """Validate the authored tile/cue contract before activating offline audio."""
    if not isinstance(data, dict) or set(data) != {"lessons"}:
        raise ValueError("Workshop needs its authored lesson list.")
    lessons = data["lessons"]
    if not isinstance(lessons, list) or [item.get("id") for item in lessons if isinstance(item, dict)] != ["who-does-what", "useful-detail", "ask-and-explain"]:
        raise ValueError("Workshop lesson identities differ from the pilot.")
    result = {}
    task_ids = set()

    def text(value):
        if not isinstance(value, str) or not value.strip():
            raise ValueError("Workshop contains empty text.")

    def line(item):
        if not isinstance(item, dict) or set(item) != {"cue", "text"} or not isinstance(item["cue"], str) or not item["cue"].startswith("workshop:"):
            raise ValueError("Workshop cue does not match its namespace.")
        add(result, item["cue"], item["text"])

    def task(item, follow):
        fields = {"id", "kind", "prompt", "tiles", "acceptedOrders", "hint", "explanation"} | ({"followUp"} if follow else set())
        if not isinstance(item, dict) or set(item) != fields or item["kind"] not in {"build", "expand", "repair"}:
            raise ValueError("Workshop task shape differs from its contract.")
        text(item["id"])
        if item["id"] in task_ids:
            raise ValueError("Workshop tasks must have distinct identities.")
        task_ids.add(item["id"])
        tiles = item["tiles"]
        if not isinstance(tiles, list) or not 4 <= len(tiles) <= 12:
            raise ValueError("Workshop tile inventory is invalid.")
        ids = set()
        for tile in tiles:
            if not isinstance(tile, dict) or set(tile) != {"id", "text"}:
                raise ValueError("Workshop tile shape is invalid.")
            text(tile["id"]); text(tile["text"])
            if tile["id"] in ids:
                raise ValueError("Workshop tile identities repeat.")
            ids.add(tile["id"])
        orders = item["acceptedOrders"]
        if not isinstance(orders, list) or not orders:
            raise ValueError("Workshop needs accepted orders.")
        for order in orders:
            if not isinstance(order, list) or not all(isinstance(key, str) for key in order) or not 3 <= len(order) <= len(ids) or len(set(order)) != len(order) or not set(order) <= ids:
                raise ValueError("Workshop accepted order references invalid tiles.")
        for field in ("prompt", "hint", "explanation"):
            line(item[field])
        if follow:
            follow_up = item["followUp"]
            if not isinstance(follow_up, dict) or set(follow_up) != {"prompt", "choices"}:
                raise ValueError("Workshop follow-up shape differs.")
            line(follow_up["prompt"])
            choices = follow_up["choices"]
            if not isinstance(choices, list) or len(choices) != 2 or sum(choice.get("correct") is True for choice in choices if isinstance(choice, dict)) != 1:
                raise ValueError("Workshop follow-up needs one correct answer.")
            choice_ids = set()
            for choice in choices:
                if not isinstance(choice, dict) or set(choice) != {"id", "text", "correct", "feedback"} or not isinstance(choice["correct"], bool):
                    raise ValueError("Workshop choice shape differs.")
                text(choice["id"]); text(choice["text"])
                if choice["id"] in choice_ids:
                    raise ValueError("Workshop choices repeat.")
                choice_ids.add(choice["id"])
                line(choice["feedback"])

    for lesson in lessons:
        if set(lesson) != {"id", "title", "objective", "model", "practice", "fresh", "conversation"}:
            raise ValueError("Workshop lesson shape differs.")
        text(lesson["title"]); text(lesson["objective"])
        if not isinstance(lesson["model"], dict) or set(lesson["model"]) != {"sentence", "narration"}:
            raise ValueError("Workshop model shape differs.")
        text(lesson["model"]["sentence"])
        line(lesson["model"]["narration"])
        task(lesson["practice"], True)
        if not isinstance(lesson["fresh"], list) or len(lesson["fresh"]) != 2:
            raise ValueError("Workshop needs two fresh variants.")
        for item in lesson["fresh"]:
            task(item, False)
        line(lesson["conversation"])
    if len(result) != 42:
        raise ValueError("Workshop must provide forty-two authored cues.")
    return result


def catalogs():
    regular = read_json(ROOT / "scripts/narration-scripts.json")
    tutor = read_json(ROOT / "src/data/tutorLesson.json")
    story = read_json(ROOT / "src/data/tutorStory.json")
    teachers = [read_json(ROOT / "src/data" / name) for name in ("teacherLesson.json", "teacherLevelTwo.json")]
    profiles = tutor["guides"]
    if set(profiles) != set(GUIDES):
        raise ValueError("The authored tutor guide list differs from the six-guide contract.")
    voices = {guide: profiles[guide]["voice"] for guide in GUIDES}
    if len(set(voices.values())) != len(GUIDES) or not all(re.fullmatch(r"a[mf]_[a-z]+", v) for v in voices.values()):
        raise ValueError("Expected six distinct American English voices.")
    common = {}
    for cue, line in regular.items():
        if ":" in cue:
            raise ValueError("Regular narration may not use reserved cue namespaces.")
        add(common, cue, line)
    add(common, "tutor:finish", tutor["finish"])
    for scene, data in tutor["rounds"].items():
        for kind in ("prompt", "hint", "correct"):
            add(common, f"tutor:{scene}-{kind}", data[kind])
    for cue in ("intro", "finish", "practice", "direct"):
        add(common, f"story:{cue}", story[cue])
    for scene in story["scenes"]:
        for kind in ("prompt", "hint", "correct"):
            add(common, f"story:{scene['id']}-{kind}", scene[kind])
    retelling = read_json(ROOT / "src/data/storyRetelling.json")
    for cue, line in retelling_catalog(retelling, [scene["id"] for scene in story["scenes"]]).items():
        add(common, cue, line)
    for teacher in teachers:
        if " ".join(teacher["words"]) != teacher["sentence"]:
            raise ValueError("Teacher tokens do not match the narrated sentence.")
        add(common, teacher["sentenceCue"], teacher["sentence"])
        for clue in teacher["clues"]:
            if not isinstance(clue["wordIndex"], int) or not 0 <= clue["wordIndex"] < len(teacher["words"]):
                raise ValueError("Teacher word position is invalid.")
            if teacher["words"][clue["wordIndex"]].lower().rstrip(".") != clue["word"].lower():
                raise ValueError("Teacher clue does not point at its authored word.")
            add(common, clue["cue"], clue["text"])
    third = read_json(ROOT / "src/data/teacherLevelThree.json")
    if third["storyCue"] != "teacher-three:story" or third["questionCue"] != "teacher-three:question":
        raise ValueError("Level 3 story and question cues do not match the lesson contract.")
    add(common, third["storyCue"], third["story"])
    add(common, third["questionCue"], third["question"])
    if sorted((choice["id"], choice["cue"]) for choice in third["choices"]) != [
        (name, f"teacher-three:{name}") for name in ("boots", "gate", "leaves")
    ]:
        raise ValueError("Level 3 choice cues do not match the lesson contract.")
    for choice in third["choices"]:
        add(common, choice["cue"], choice["feedback"])
    for cue, line in workshop_catalog(read_json(ROOT / "src/data/sentenceWorkshop.json")).items():
        add(common, cue, line)
    for cue, line in reading_catalog(read_json(ROOT / "src/data/readingPilot.json")).items():
        add(common, cue, line)
    for cue, line in reading_extension_catalog(read_json(ROOT / "src/data/readingExtension.json")).items():
        add(common, cue, line)
    for cue, line in print_first_words_catalog(read_json(ROOT / "src/data/printFirstWords.json")).items():
        add(common, cue, line)
    for cue, line in reading_scenes_catalog(read_json(ROOT / "src/data/readingScenes.json")).items():
        add(common, cue, line)
    for cue, line in conversation_repair_catalog(read_json(ROOT / "src/data/conversationRepair.json")).items():
        add(common, cue, line)
    for cue, line in conversation_practice_catalog(read_json(ROOT / "src/data/conversationPractice.json")).items():
        add(common, cue, line)
    for cue, line in story_studio_catalog(read_json(ROOT / "src/data/storyStudio.json")).items():
        add(common, cue, line)
    for cue, line in reading_next_catalog(read_json(ROOT / "src/data/readingNext.json")).items():
        add(common, cue, line)
    for cue, line in sentence_details_catalog(read_json(ROOT / "src/data/sentenceDetails.json")).items():
        add(common, cue, line)
    for cue, line in reading_short_u_catalog(read_json(ROOT / "src/data/readingShortU.json")).items():
        add(common, cue, line)
    for cue, line in reading_consonants_catalog(read_json(ROOT / "src/data/readingConsonants.json")).items():
        add(common, cue, line)
    for cue, line in sentence_compare_catalog(read_json(ROOT / "src/data/sentenceCompare.json")).items():
        add(common, cue, line)
    full = {}
    for guide in GUIDES:
        by_guide = common.copy()
        add(by_guide, "tutor:intro", profiles[guide]["intro"])
        if guide == "chase":
            add(by_guide, "drawer:clue", "Come on, it's in the top drawer.")
            add(by_guide, "drawer:surprise", "Wait, it's empty? No way, that's impossible! I'm sure I put it there.")
        full[guide] = by_guide
    return voices, full


def configure_offline() -> None:
    for var, folder in {"TMP": "tmp", "TEMP": "tmp", "TMPDIR": "tmp", "XDG_CACHE_HOME": "cache",
                        "HF_HOME": "huggingface", "NUMBA_CACHE_DIR": "numba"}.items():
        cache = guarded(ROOT / ".cache/tts" / folder)
        if not cache.is_dir():
            raise RuntimeError(f"Missing project-local TTS cache: {cache.relative_to(ROOT)}")
        os.environ[var] = str(cache)
    os.environ.update(HF_HUB_OFFLINE="1", TRANSFORMERS_OFFLINE="1", HF_HUB_DISABLE_TELEMETRY="1", DO_NOT_TRACK="1")


def model_info():
    model_dir = guarded(ROOT / ".cache/tts/models")
    manifest = read_json(model_dir / "manifest.json")
    paths = [model_dir / key for key in ("kokoro-v1.0.onnx", "voices-v1.0.bin")]
    hashes = {path.name: digest(path) for path in paths}
    if any(value != manifest["files"][name]["sha256"] for name, value in hashes.items()):
        raise RuntimeError("Local Kokoro weights do not match the cached SHA-256 manifest.")
    return paths, hashes


def clip_info(path, sf, np):
    audio, rate = sf.read(path, dtype="float32")
    if audio.ndim != 1 or rate != RATE or audio.size < rate * 0.12 or not np.isfinite(audio).all():
        raise ValueError("Decoded clip must be 24 kHz mono and contain audible-length finite PCM.")
    if float(np.sqrt(np.mean(audio ** 2))) < 0.002 or float(np.abs(audio).max()) > 1:
        raise ValueError("Decoded clip is silent or clipped.")
    seconds = audio.size / rate
    size = path.stat().st_size
    bitrate = size * 8 / seconds / 1000
    if not 25 <= bitrate <= 55:
        raise ValueError(f"Unexpected MP3 bitrate: {bitrate:.1f} kbps.")
    return {"sha256": digest(path), "bytes": size, "seconds": round(seconds, 4), "kbps": round(bitrate, 2)}


def index_bytes(entries, scope):
    lines = [
        f"// Generated by scripts/generate-guide-bank.py ({scope}). Do not edit.",
        "import type { AudioSource } from 'expo-audio';",
        "import type { GuideId } from './model';",
        "export const guideBank: Partial<Record<GuideId, Readonly<Record<string, AudioSource>>>> = {",
    ]
    for guide, bank in entries.items():
        lines.append(f"  {guide}: {{")
        for cue, item in sorted(bank.items()):
            lines.append(f"    '{cue}': require('../../assets/audio/guide-bank/{item['file']}'),")
        lines.append("  },")
    return ("\n".join(lines + ["};", ""])).encode("utf-8")


def run(args):
    voices, full = catalogs()
    verify = args.verify_full or args.verify_pilot
    is_pilot = args.pilot or args.verify_pilot
    scope = "pilot" if is_pilot else "full"
    work = {guide: {PILOT_CUE: PILOT_LINE} for guide in GUIDES} if is_pilot else full
    if args.plan:
        print(json_bytes({"guides": voices, "cues_per_guide": {k: len(v) for k, v in work.items()},
                          "cues_total": sum(map(len, work.values())), "speed": SPEED, "codec": CODEC}).decode())
        return

    configure_offline()
    import numpy as np
    import soundfile as sf

    if "MP3" not in sf.available_formats():
        raise RuntimeError("Project-local SoundFile does not provide MP3 encoding.")
    paths, hashes = model_info()
    identity_fields = {"schema": SCHEMA, "model": hashes, "speed": SPEED, "locale": LOCALE, "sample_rate": RATE,
                       "codec": CODEC, "libsndfile": sf.__libsndfile_version__, "soundfile": sf.__version__}
    if not verify:
        for folder in (PACK, PACK / ".staging", PACK / "clips"):
            output(folder).mkdir(parents=True, exist_ok=True)

    engine = None

    def render(line, voice):
        nonlocal engine
        if engine is None:
            import onnxruntime as ort
            from kokoro_onnx import Kokoro
            options = ort.SessionOptions()
            options.intra_op_num_threads = min(4, os.cpu_count() or 1)
            options.inter_op_num_threads = 1
            engine = Kokoro.from_session(
                ort.InferenceSession(str(paths[0]), sess_options=options, providers=["CPUExecutionProvider"]),
                str(paths[1]),
            )
            if not set(voices.values()).issubset(engine.voices.files):
                raise RuntimeError("A listening-approved voice is not in the cached Kokoro model.")
        pcm, sample_rate = engine.create(line, voice=voice, speed=SPEED, lang=LOCALE)
        if pcm.ndim != 1 or sample_rate != RATE or not pcm.size or not np.isfinite(pcm).all():
            raise ValueError("Invalid synthesis output.")
        peak = float(np.abs(pcm).max())
        if peak < 0.02:
            raise ValueError("Silent synthesis output.")
        return np.pad(pcm * min(1.0, 0.9 / peak), (int(RATE * 0.04), int(RATE * 0.12)))

    records = {}
    seen = {}
    rendered = 0
    for guide, cues in work.items():
        records[guide] = {}
        for cue, line in sorted(cues.items()):
            fields = {**identity_fields, "voice": voices[guide], "text": line}
            clip_key = hashlib.sha256(json_bytes(fields)).hexdigest()
            if clip_key not in seen:
                rel = f"clips/{clip_key}.mp3"
                clip = output(PACK / rel)
                cache = output(PACK / f"clips/{clip_key}.json")
                cached = None
                try:
                    item = read_json(cache)
                    if item["identity"] == fields and item["sha256"] == digest(clip) and item["file"] == rel:
                        cached = item
                except (OSError, ValueError, KeyError, TypeError):
                    pass
                if cached is None:
                    if args.full and args.max_render is not None and rendered >= args.max_render:
                        print(f"Batch stopped after {rendered} new clips; cached clips kept, active index unchanged.",
                              flush=True)
                        return
                    if verify:
                        raise RuntimeError(f"Missing or altered clip: {guide}/{cue}")
                    pcm = render(line, voices[guide])
                    with tempfile.NamedTemporaryFile(dir=output(PACK / ".staging"), suffix=".mp3", delete=False) as file:
                        temp = Path(file.name)
                    try:
                        sf.write(temp, pcm, RATE, **CODEC)
                        info = clip_info(temp, sf, np)
                        if abs(info["seconds"] - pcm.size / RATE) > 0.20:
                            raise ValueError("MP3 duration differs unexpectedly from the source.")
                        temp.replace(clip)
                    finally:
                        temp.unlink(missing_ok=True)
                    cached = {"identity": fields, **info, "file": rel}
                    atomic_bytes(cache, json_bytes(cached))
                    rendered += 1
                    print(f"{guide}/{cue}: {info['bytes']} B, {info['kbps']:.1f} kbps", flush=True)
                elif verify:
                    info = clip_info(clip, sf, np)
                    if any(cached[k] != value for k, value in info.items()):
                        raise RuntimeError(f"Invalid clip metadata: {guide}/{cue}")
                seen[clip_key] = cached
            records[guide][cue] = {k: v for k, v in seen[clip_key].items() if k != "identity"}
    if is_pilot and len({row[PILOT_CUE]["sha256"] for row in records.values()}) != len(GUIDES):
        raise RuntimeError("The six pilot clips are not distinct.")
    total = sum(entry["bytes"] for entry in seen.values())
    manifest = {"mode": scope, **identity_fields, "voices": voices, "entries": records,
                "unique_files": len(seen), "bytes": total}
    path = output(PACK / f"{scope}.json")
    index = index_bytes(records, scope)
    if verify:
        if read_json(path) != manifest:
            raise RuntimeError(f"The {scope} manifest does not match the requested narration.")
        if not is_pilot and output(INDEX).read_bytes() != index:
            raise RuntimeError("The active full index does not match the requested narration.")
    else:
        atomic_bytes(path, json_bytes(manifest))
        if not is_pilot or not output(INDEX).exists():
            atomic_bytes(INDEX, index)
    print(f"{scope}: {sum(map(len, records.values()))} guide/cue entries, {len(seen)} unique files, "
          f"{rendered} rendered, {total:,} bytes", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    for option in ("plan", "pilot", "full", "verify-pilot", "verify-full"):
        mode.add_argument("--" + option, action="store_true")
    parser.add_argument("--max-render", type=int, help="For --full, stop after this many new clips without activating a partial bank.")
    args = parser.parse_args()
    if args.max_render is not None and (not args.full or args.max_render < 1):
        parser.error("--max-render needs --full and a positive integer")
    run(args)
