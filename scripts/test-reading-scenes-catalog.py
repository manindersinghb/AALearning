"""Offline controlled scene guards; no speech runtime or generation."""
import copy
import importlib.util
import json
from pathlib import Path
import unittest
from reading_scenes_catalog import reading_scenes_catalog

ROOT = Path(__file__).resolve().parent.parent
DATA = json.loads((ROOT / "src/data/readingScenes.json").read_text(encoding="utf-8"))


def changed(path, value):
    data = copy.deepcopy(DATA)
    target = data
    for key in path[:-1]:
        target = target[key]
    target[path[-1]] = value
    return data


class ReadingScenesCatalog(unittest.TestCase):
    def test_complete_ordinary_text_catalog_returns_a_copy(self):
        result = reading_scenes_catalog(DATA)
        self.assertEqual(16, len(result))
        self.assertEqual(DATA["lines"], result)
        result["scenes:texts:intro"] = "Changed only the returned dictionary."
        self.assertNotEqual(DATA["lines"]["scenes:texts:intro"], result["scenes:texts:intro"])

    def test_malformed_types_fail_as_value_errors_before_hashing_or_iteration(self):
        cases = [
            ([], None),
            (["graphemes"], {}),
            (["lines"], []),
            (["texts"], []),
            (["texts", "passages"], {}),
            (["texts", "passages", 0], []),
            (["texts", "passages", 0, "id"], {}),
            (["texts", "passages", 0, "text"], []),
            (["texts", "passages", 0, "referenceCue"], []),
            (["texts", "passages", 0, "questionCue"], {}),
            (["texts", "passages", 0, "hintCue"], None),
            (["texts", "passages", 0, "choices"], {}),
            (["texts", "passages", 0, "choices", 0], []),
            (["texts", "passages", 0, "choices", 0, "id"], []),
            (["texts", "passages", 0, "choices", 0, "text"], {}),
            (["texts", "passages", 0, "choices", 0, "correct"], 1),
            (["texts", "passages", 0, "choices", 0, "correct"], "true"),
            (["texts", "passages", 0, "choices", 0, "feedbackCue"], {}),
        ]
        for path, value in cases:
            with self.subTest(path=path, value=value), self.assertRaises(ValueError):
                reading_scenes_catalog(changed(path, value) if path else value)

    def test_rejects_schema_count_and_blank_text_changes(self):
        cases = [
            (["graphemes"], [{"letter": "u", "capital": "U", "referenceCue": "scenes:texts:intro"}]),
            (["texts", "id"], "another-unit"),
            (["texts", "title"], " "),
            (["texts", "objective"], ""),
            (["texts", "coachText"], "\t"),
            (["texts", "passages"], DATA["texts"]["passages"][:2]),
            (["texts", "passages", 0, "choices"], DATA["texts"]["passages"][0]["choices"][:1]),
        ]
        malformed = [changed(path, value) for path, value in cases]
        extra = copy.deepcopy(DATA)
        extra["texts"]["passages"][0]["score"] = 1
        malformed.append(extra)
        for index, data in enumerate(malformed):
            with self.subTest(mutation=index), self.assertRaises(ValueError):
                reading_scenes_catalog(data)

    def test_rejects_location_event_order_and_coordinated_subject_regressions(self):
        cases = [
            (["texts", "passages", 0, "text"], "Sam sat on a rug. A cat sat on Sam."),
            (["texts", "passages", 1, "text"], "Dan got a map. Dan got a cap. Dan sat."),
            (["texts", "passages", 2, "text"], "Pam can dig. Sam can mop. Pam and Sam can dig."),
            (["lines", "scenes:texts:cat-on-sam:question"], "Where did Sam sit?"),
            (["lines", "scenes:texts:dan-cap-map:question"], "What did Dan get first?"),
            (["lines", "scenes:texts:pam-tim-dig:question"], "Who dug with Pam?"),
            (["texts", "passages", 0, "choices", 1, "correct"], True),
            (["texts", "passages", 1, "choices", 1, "correct"], False),
            (["texts", "passages", 2, "choices", 0, "text"], "Pam and Sam"),
            (["texts", "passages", 0, "choices", 1, "id"], "on-sam"),
        ]
        for path, value in cases:
            with self.subTest(path=path), self.assertRaises(ValueError):
                reading_scenes_catalog(changed(path, value))

    def test_rejects_missing_cross_task_foreign_phoneme_and_unreferenced_cues(self):
        cases = [
            (["texts", "introCue"], "scenes:texts:missing"),
            (["texts", "passages", 0, "referenceCue"], "scenes:texts:dan-cap-map:reference"),
            (["texts", "passages", 1, "choices", 0, "feedbackCue"], "scenes:texts:dan-cap-map:map"),
            (["lines", "scenes:texts:cat-on-sam:reference"], "A cat sat on a mat."),
            (["lines", "scenes:texts:cat-on-sam:hint"], " "),
            (["lines", "scenes:texts:cat-on-sam:hint"], []),
            (["lines", "scenes:texts:cat-on-sam:hint"], "ɑ"),
            (["lines", "scenes:texts:cat-on-sam:hint"], '<phoneme alphabet="ipa">a</phoneme>'),
        ]
        malformed = [changed(path, value) for path, value in cases]
        for replacement in ("reading2:texts:intro", "scenes:texts:unused", 1):
            data = copy.deepcopy(DATA)
            data["lines"][replacement] = data["lines"].pop("scenes:texts:intro")
            malformed.append(data)
        extra = copy.deepcopy(DATA)
        extra["lines"]["scenes:texts:unused"] = "Unused line."
        malformed.append(extra)
        for index, data in enumerate(malformed):
            with self.subTest(mutation=index), self.assertRaises(ValueError):
                reading_scenes_catalog(data)

    def test_all_six_voices_receive_the_complete_scene_catalog(self):
        spec = importlib.util.spec_from_file_location("guide_bank", ROOT / "scripts/generate-guide-bank.py")
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        voices, catalogs = module.catalogs()
        self.assertEqual(6, len(set(voices.values())))
        expected = reading_scenes_catalog(DATA)
        for guide in voices:
            self.assertEqual(expected, {cue: line for cue, line in catalogs[guide].items() if cue.startswith("scenes:")})


if __name__ == "__main__":
    unittest.main()
