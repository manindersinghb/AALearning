"""Offline print-first contract checks; no synthesis or speech-runtime imports."""
import copy
import importlib.util
import json
from pathlib import Path
import unittest
from print_first_words_catalog import print_first_words_catalog

ROOT = Path(__file__).resolve().parent.parent
DATA = json.loads((ROOT / "src/data/printFirstWords.json").read_text(encoding="utf-8"))


class PrintFirstWordsCatalog(unittest.TestCase):
    def test_complete_ordinary_text_catalog(self):
        self.assertEqual(42, len(print_first_words_catalog(DATA)))

    def test_rejects_picture_identity_description_and_choice_mismatches(self):
        for mutation in ("picture-id", "picture-missing", "description", "target-leak", "duplicate-choice", "foreign-choice", "wrong-answer", "model-picture"):
            data = copy.deepcopy(DATA)
            if mutation == "picture-id": data["pictureIds"][0] = "dog"
            if mutation == "picture-missing": data["pictures"].pop()
            if mutation == "description": data["pictures"][0]["description"] = data["pictures"][6]["description"]
            if mutation == "target-leak": data["pictures"][0]["description"] = "A map is shown."
            if mutation == "duplicate-choice": data["guided"][0]["choices"] = ["pig", "pig"]
            if mutation == "foreign-choice": data["guided"][0]["choices"] = ["pig", "dog"]
            if mutation == "wrong-answer": data["freshPool"][0]["answer"] = "cap"
            if mutation == "model-picture": data["model"]["picture"] = "mat"
            with self.subTest(mutation=mutation), self.assertRaises(ValueError):
                print_first_words_catalog(data)

    def test_rejects_phase_reuse_bad_targets_and_unsolvable_fresh_forms(self):
        for mutation in ("phase-reuse", "duplicate-id", "unknown-letter", "vowel", "blueprint", "short-pool", "model-choice-field"):
            data = copy.deepcopy(DATA)
            if mutation == "phase-reuse": data["freshPool"][0] = copy.deepcopy(data["guided"][0])
            if mutation == "duplicate-id": data["freshPool"][1]["id"] = data["freshPool"][0]["id"]
            if mutation == "unknown-letter": data["freshPool"][0]["word"] = "cut"
            if mutation == "vowel": data["freshPool"][0]["vowel"] = "i"
            if mutation == "blueprint": data["blueprint"] = ["a", "i", "i", "o", "o"]
            if mutation == "short-pool": data["freshPool"] = data["freshPool"][:2] + data["freshPool"][4:]
            if mutation == "model-choice-field": data["model"]["choices"] = ["map", "mat"]
            with self.subTest(mutation=mutation), self.assertRaises(ValueError):
                print_first_words_catalog(data)

    def test_rejects_missing_foreign_or_phoneme_narration(self):
        for mutation in ("missing", "foreign", "unreferenced", "ipa", "markup", "reference", "feedback-link"):
            data = copy.deepcopy(DATA)
            if mutation == "missing": data["guided"][0]["hintCue"] = "printword:missing:cue"
            if mutation == "foreign": data["lines"]["reading2:word:map"] = data["lines"].pop("printword:word:map")
            if mutation == "unreferenced": data["lines"]["printword:unused"] = "Unused narration."
            if mutation == "ipa": data["lines"]["printword:pig:hint"] = "ɪ"
            if mutation == "markup": data["lines"]["printword:pig:hint"] = '<phoneme alphabet="ipa">i</phoneme>'
            if mutation == "reference": data["lines"]["printword:word:map"] = "Mat."
            if mutation == "feedback-link": data["freshPool"][0]["correctCue"] = "printword:cap:correct"
            with self.subTest(mutation=mutation), self.assertRaises(ValueError):
                print_first_words_catalog(data)

    def test_keeps_fresh_target_tokens_out_of_teaching_narration(self):
        for key, line in (("printword:intro", "Look at the word cat."), ("printword:fresh-intro", "Your next words are pin and mop."), ("printword:model:map", "Compare map with mat."), ("printword:pig:hint", "Compare the ending with pin."), ("printword:pot:correct", "Pot and dot have different first letters.")):
            data = copy.deepcopy(DATA)
            data["lines"][key] = line
            with self.subTest(cue=key), self.assertRaises(ValueError):
                print_first_words_catalog(data)

    def test_all_six_voices_receive_the_closed_catalog(self):
        spec = importlib.util.spec_from_file_location("guide_bank", ROOT / "scripts/generate-guide-bank.py")
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        voices, catalogs = module.catalogs()
        self.assertEqual(6, len(set(voices.values())))
        expected = print_first_words_catalog(DATA)
        for guide in voices:
            self.assertEqual(expected, {cue: line for cue, line in catalogs[guide].items() if cue.startswith("printword:")})


if __name__ == "__main__":
    unittest.main()
