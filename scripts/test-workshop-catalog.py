"""Offline authored-contract checks; does not import or run the speech engine."""
import copy
import importlib.util
import json
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location("guide_bank", ROOT / "scripts/generate-guide-bank.py")
bank = importlib.util.module_from_spec(spec)
spec.loader.exec_module(bank)
DATA = json.loads((ROOT / "src/data/sentenceWorkshop.json").read_text(encoding="utf-8"))

class WorkshopCatalog(unittest.TestCase):
    def test_complete_namespace(self):
        lines = bank.workshop_catalog(DATA)
        self.assertEqual(42, len(lines))
        self.assertTrue(all(key.startswith("workshop:") for key in lines))

    def test_rejects_bad_orders_duplicate_cues_and_ambiguous_follow_up(self):
        for mutation in ("order", "cue", "choices", "variant", "namespace"):
            data = copy.deepcopy(DATA)
            lesson = data["lessons"][0]
            if mutation == "order": lesson["fresh"][0]["acceptedOrders"][0].append("missing")
            if mutation == "cue": lesson["conversation"]["cue"] = lesson["model"]["narration"]["cue"]
            if mutation == "choices": lesson["practice"]["followUp"]["choices"][0]["correct"] = True
            if mutation == "variant": lesson["fresh"] = []
            if mutation == "namespace": lesson["conversation"]["cue"] = "teacher:foreign"
            with self.subTest(mutation=mutation), self.assertRaises(ValueError): bank.workshop_catalog(data)

    def test_six_guides_receive_identical_workshop_text(self):
        voices, catalogs = bank.catalogs()
        expected = bank.workshop_catalog(DATA)
        self.assertEqual(6, len(set(voices.values())))
        for guide in voices:
            self.assertEqual(expected, {key: value for key, value in catalogs[guide].items() if key.startswith("workshop:")})

if __name__ == "__main__": unittest.main()
