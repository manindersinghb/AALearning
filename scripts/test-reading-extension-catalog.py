"""Offline extension content guards; no speech engine or generation."""
import copy
import importlib.util
import json
from pathlib import Path
import unittest
from reading_extension_catalog import reading_extension_catalog

ROOT = Path(__file__).resolve().parent.parent
DATA = json.loads((ROOT / "src/data/readingExtension.json").read_text(encoding="utf-8"))


class ReadingExtensionCatalog(unittest.TestCase):
    def test_complete_ordinary_text_catalog(self):
        self.assertEqual(50, len(reading_extension_catalog(DATA)))

    def test_rejects_unsolvable_or_untaught_spelling(self):
        for mutation in ("duplicate", "missing", "untaught", "chain", "case", "letters"):
            data = copy.deepcopy(DATA)
            if mutation == "duplicate": data["builder"]["rounds"][0]["tiles"] = ["d", "o", "t", "t"]
            if mutation == "missing": data["builder"]["rounds"][0]["tiles"] = ["d", "o", "p", "a"]
            if mutation == "untaught": data["builder"]["rounds"][0]["tiles"] = ["d", "o", "t", "z"]
            if mutation == "chain": data["builder"]["rounds"][0]["word"] = "dog"
            if mutation == "case": data["graphemes"][0]["capital"] = "C"
            if mutation == "letters": data["builder"]["newLetters"].append("z")
            with self.subTest(mutation=mutation), self.assertRaises(ValueError):
                reading_extension_catalog(data)

    def test_rejects_sound_and_meaning_answer_regressions(self):
        for mutation in ("position", "sound-answer", "sound-choices", "double-answer", "reversed-answer", "text", "question", "feedback-link"):
            data = copy.deepcopy(DATA)
            if mutation == "position": data["sounds"]["rounds"][0]["position"] = "first"
            if mutation == "sound-answer": data["sounds"]["rounds"][0]["answer"] = "p"
            if mutation == "sound-choices": data["sounds"]["rounds"][0]["choices"] = ["o", "l", "i"]
            if mutation == "double-answer": data["texts"]["passages"][0]["choices"][1]["correct"] = True
            if mutation == "reversed-answer":
                data["texts"]["passages"][1]["choices"][0]["correct"] = True
                data["texts"]["passages"][1]["choices"][1]["correct"] = False
            if mutation == "text": data["texts"]["passages"][0]["text"] += " The dog runs."
            if mutation == "question": data["lines"]["reading2:texts:dan-sam:question"] = "Who sat first?"
            if mutation == "feedback-link": data["texts"]["passages"][0]["choices"][0]["feedbackCue"] = "reading2:texts:dan-sam:sam"
            with self.subTest(mutation=mutation), self.assertRaises(ValueError):
                reading_extension_catalog(data)

    def test_rejects_missing_foreign_or_phoneme_cues(self):
        for mutation in ("missing", "foreign", "unreferenced", "ipa", "markup", "reference"):
            data = copy.deepcopy(DATA)
            if mutation == "missing": data["builder"]["rounds"][0]["hintCue"] = "reading2:missing:cue"
            if mutation == "foreign": data["lines"]["reading:word:dot"] = data["lines"].pop("reading2:word:dot")
            if mutation == "unreferenced": data["lines"]["reading2:unused:cue"] = "An unused line."
            if mutation == "ipa": data["lines"]["reading2:sounds:pot:hint"] = "ɑ"
            if mutation == "markup": data["lines"]["reading2:sounds:pot:hint"] = '<phoneme alphabet="ipa">o</phoneme>'
            if mutation == "reference": data["lines"]["reading2:word:dot"] = "Dog."
            with self.subTest(mutation=mutation), self.assertRaises(ValueError):
                reading_extension_catalog(data)

    def test_all_six_voices_receive_the_whole_extension_catalog(self):
        spec = importlib.util.spec_from_file_location("guide_bank", ROOT / "scripts/generate-guide-bank.py")
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        voices, catalogs = module.catalogs()
        self.assertEqual(6, len(set(voices.values())))
        expected = reading_extension_catalog(DATA)
        for guide in voices:
            self.assertEqual(expected, {cue: line for cue, line in catalogs[guide].items() if cue.startswith("reading2:")})


if __name__ == "__main__":
    unittest.main()
