"""Offline content guards; no speech engine, synthesis or downloads."""
import copy
import importlib.util
import json
from pathlib import Path
import unittest
from reading_catalog import reading_catalog

ROOT = Path(__file__).resolve().parent.parent
DATA = json.loads((ROOT / "src/data/readingPilot.json").read_text(encoding="utf-8"))

class ReadingCatalog(unittest.TestCase):
    def test_complete_whole_word_catalog(self):
        self.assertEqual(49, len(reading_catalog(DATA)))

    def test_rejects_untaught_text_bad_answers_missing_cues_and_phoneme_payload(self):
        for mutation in ("text", "answer", "cue", "phoneme", "tiles", "case"):
            data = copy.deepcopy(DATA)
            if mutation == "text": data["texts"]["passages"][0]["text"] += " The cat."
            if mutation == "answer": data["texts"]["passages"][0]["choices"][1]["correct"] = True
            if mutation == "cue": data["builder"]["rounds"][0]["hintCue"] = "reading:missing:cue"
            if mutation == "phoneme": data["lines"]["reading:word:am"] = "/æ/"
            if mutation == "tiles": data["builder"]["rounds"][0]["tiles"] = ["a", "a", "t"]
            if mutation == "case": data["graphemes"][0]["capital"] = "N"
            with self.subTest(mutation=mutation), self.assertRaises(ValueError): reading_catalog(data)

    def test_all_six_voices_receive_identical_reading_lines(self):
        spec = importlib.util.spec_from_file_location("guide_bank", ROOT / "scripts/generate-guide-bank.py")
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        voices, catalogs = module.catalogs()
        self.assertEqual(6, len(set(voices.values())))
        expected = reading_catalog(DATA)
        for guide in voices:
            self.assertEqual(expected, {cue: line for cue, line in catalogs[guide].items() if cue.startswith("reading:")})

if __name__ == "__main__": unittest.main()
