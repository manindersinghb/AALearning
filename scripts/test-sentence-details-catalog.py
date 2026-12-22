"""Offline description-content guards; no synthesis, network or app build."""
import copy
import importlib.util
import json
from pathlib import Path
import unittest

from sentence_details_catalog import sentence_details_catalog


ROOT = Path(__file__).resolve().parent.parent
DATA = json.loads((ROOT / "src/data/sentenceDetails.json").read_text(encoding="utf-8"))


def changed(path, value):
    if not path:
        return value
    data = copy.deepcopy(DATA)
    target = data
    for key in path[:-1]:
        target = target[key]
    target[path[-1]] = value
    return data


def at(data, path):
    for key in path:
        data = data[key]
    return data


def line_paths(item, prefix=()):
    if isinstance(item, dict):
        if set(item) == {"cue", "text"}:
            yield prefix
        else:
            for key, value in item.items():
                yield from line_paths(value, prefix + (key,))
    elif isinstance(item, list):
        for key, value in enumerate(item):
            yield from line_paths(value, prefix + (key,))


class SentenceDetailsCatalog(unittest.TestCase):
    invalid_cases = 0

    def reject(self, data, label):
        with self.subTest(mutation=label), self.assertRaises(ValueError):
            sentence_details_catalog(data)
        type(self).invalid_cases += 1

    @classmethod
    def tearDownClass(cls):
        print(f"Description guard rejected {cls.invalid_cases} malformed or semantic cases.")

    def test_reviewed_targets_followups_and_copy_are_independent_of_source_solver(self):
        result = sentence_details_catalog(DATA)
        self.assertEqual(20, len(result))
        self.assertEqual(20, len(list(line_paths(DATA))))
        tasks = [DATA["practice"], *DATA["fresh"]]
        self.assertEqual(["yellow-book", "striped-mugs", "long-scarf"], [task["id"] for task in tasks])
        expected = ["Owen puts the yellow book on the shelf.",
                    "The two striped mugs are on the tray.",
                    "The long red scarf hangs beside the coat."]
        for task, target in zip(tasks, expected, strict=True):
            rendered = set()
            lookup = {tile["id"]: tile["text"] for tile in task["tiles"]}
            for order in task["acceptedOrders"]:
                rendered.add(" ".join(lookup[key] for key in order).replace(" .", "."))
            self.assertEqual({target}, rendered)
        self.assertEqual([[True, False], [False, True], [True, False]],
                         [[choice["correct"] for choice in task["followUp"]["choices"]] for task in tasks])
        result["details:model"] = "Only this returned dictionary changes."
        self.assertNotEqual(result["details:model"], DATA["model"]["narration"]["text"])

    def test_malformed_values_fail_as_value_errors_before_hashing_and_iteration(self):
        cases = [([], None), ([], []), ([], True),
                 (["objective"], []), (["model"], []), (["model", "narration"], {}),
                 (["model", "sentence"], None), (["practice"], []), (["fresh"], {}),
                 (["fresh", 0], None), (["conversation"], "Text only"),
                 (["practice", "kind"], []), (["practice", "tiles"], {}),
                 (["practice", "tiles", 0], None), (["practice", "tiles", 0, "id"], []),
                 (["practice", "tiles", 0, "text"], {}),
                 (["practice", "acceptedOrders"], {}), (["practice", "acceptedOrders", 0], {}),
                 (["practice", "acceptedOrders", 0, 0], []),
                 (["practice", "followUp"], []), (["practice", "followUp", "choices"], {}),
                 (["practice", "followUp", "choices", 0], None),
                 (["practice", "followUp", "choices", 0, "id"], []),
                 (["practice", "followUp", "choices", 0, "correct"], 1),
                 (["practice", "followUp", "choices", 0, "text"], []),
                 (["practice", "followUp", "choices", 0, "feedback", "cue"], []),
                 (["practice", "followUp", "choices", 0, "feedback", "text"], {})]
        for path, value in cases:
            self.reject(changed(path, value), path)
        for path in [(), ("model",), ("practice",), ("practice", "tiles", 0),
                     ("practice", "followUp"), ("practice", "followUp", "choices", 0),
                     ("conversation",)]:
            extra = copy.deepcopy(DATA)
            at(extra, path)["unreviewed"] = "Extra data"
            self.reject(extra, (path, "extra-field"))
            missing = copy.deepcopy(DATA)
            record = at(missing, path)
            del record[next(iter(record))]
            self.reject(missing, (path, "missing-field"))

    def test_fixed_model_task_identities_and_scenario_order_cannot_drift(self):
        for path, value in [(["id"], "describe-everything"), (["title"], "A different lesson"),
                            (["model", "sentence"], "Rae puts the green cup beside the jug."),
                            (["practice", "id"], "striped-mugs"), (["fresh", 0, "id"], "long-scarf"),
                            (["practice", "kind"], "diagnostic"), (["fresh"], []),
                            (["fresh"], DATA["fresh"] * 2),
                            (["fresh"], list(reversed(DATA["fresh"]))),
                            (["model", "narration", "text"], "Rae puts the cup by a plate. Details tell more.")]:
            self.reject(changed(path, value), path)
        changed_both = copy.deepcopy(DATA)
        changed_both["model"]["sentence"] = "Rae puts the green cup beside the jug."
        changed_both["model"]["narration"]["text"] = DATA["model"]["narration"]["text"].replace("blue", "green")
        self.reject(changed_both, "model-print-and-audio-agree-on-wrong-cup")

    def test_each_line_has_its_exact_cue_role_and_ordinary_text(self):
        for path in line_paths(DATA):
            for cue in ["details:missing", "workshop:who-model", "details:model"]:
                if at(DATA, path)["cue"] != cue:
                    self.reject(changed([*path, "cue"], cue), (path, cue))
            for value in ["", "   ", "A.", "/m/", "[m]", "æ", "<speak>Try again.</speak>"]:
                self.reject(changed([*path, "text"], value), (path, value))

    def test_solver_rejects_missing_extra_duplicate_and_reordered_tokens(self):
        for task_path in [("practice",), ("fresh", 0), ("fresh", 1)]:
            task = at(DATA, task_path)
            order = task["acceptedOrders"][0]
            extra = next(tile["id"] for tile in task["tiles"] if tile["id"] not in order)
            for orders in [[], [order[:-1]], [list(reversed(order))], [order + [extra]],
                           [order + [order[-1]]], [["not-a-tile", *order[1:]]],
                           [order, order]]:
                self.reject(changed([*task_path, "acceptedOrders"], orders), (task_path, orders))
            duplicate_tile = copy.deepcopy(task["tiles"])
            duplicate_tile[-1]["id"] = duplicate_tile[0]["id"]
            self.reject(changed([*task_path, "tiles"], duplicate_tile), (task_path, "duplicate-tile"))
        self.assertEqual(2, len(DATA["practice"]["acceptedOrders"]))
        self.reject(changed(["practice", "acceptedOrders"], DATA["practice"]["acceptedOrders"][:1]),
                    "omitted-equivalent-the-identity-path")

    def test_source_and_solver_cannot_mutually_change_the_reviewed_meaning(self):
        cases = [("practice", "yellow", "blue"), ("practice", "on", "under"),
                 ("practice", "puts", "put"), ("fresh", "mugs", "mug"),
                 ("fresh", "are", "is"), ("scarf", "long", "short"),
                 ("scarf", "hangs", "hang"), ("scarf", "beside", "under")]
        for scene, before, after in cases:
            data = copy.deepcopy(DATA)
            task = data["practice"] if scene == "practice" else data["fresh"][0 if scene == "fresh" else 1]
            for tile in task["tiles"]:
                if tile["text"] == before:
                    tile["text"] = after
            for role in ("prompt", "hint", "explanation"):
                task[role]["text"] = task[role]["text"].replace(before, after)
            self.reject(data, (scene, before, after))
        for path in [("practice", "hint"), ("fresh", 0, "hint"), ("fresh", 1, "hint")]:
            self.reject(changed([*path, "text"], "Try a word and see what happens. You can do it."), path)
        # Keep answer tiles unchanged while contradicting the scene, grammar
        # coaching or feedback. A self-consistent tile solver cannot catch this.
        replacements = [
            (("model", "narration"), "Blue tells which cup", "Blue tells where the cup is"),
            (("practice", "prompt"), "puts it on the shelf", "puts it under the shelf"),
            (("practice", "prompt"), "A blue book stays in the basket.", "The yellow book stays in the basket."),
            (("practice", "hint"), "The blue book stays behind.", "The yellow book stays behind."),
            (("practice", "explanation"), "On the shelf tells its new place.", "On the shelf tells its color."),
            (("fresh", 0, "prompt"), "Two striped mugs rest on a tray", "Two striped mugs rest under a tray"),
            (("fresh", 0, "hint"), "more than one, so choose are", "more than one, so choose is"),
            (("fresh", 0, "explanation"), "Are matches more than one mug.", "Are matches exactly one mug."),
            (("fresh", 1, "prompt"), "the red scarf is long", "the red scarf is short"),
            (("fresh", 1, "prompt"), "next to the red scarf", "next to the blue scarf"),
            (("fresh", 1, "hint"), "Length comes before color here.", "Color comes before length here."),
            (("fresh", 1, "hint"), "Choose hangs for one scarf.", "Choose hang for one scarf."),
            (("fresh", 1, "explanation"), "Hangs fits one scarf", "Hang fits one scarf"),
            (("practice", "followUp", "choices", 0, "feedback"), "answers where Owen puts the book", "identifies the book's color"),
            (("fresh", 0, "followUp", "choices", 0, "feedback"), "using is for the one remaining mug", "using are for the one remaining mug"),
            (("fresh", 0, "followUp", "choices", 1, "feedback"), "One mug uses mug and is.", "One mug uses mugs and are."),
            (("fresh", 1, "followUp", "choices", 0, "feedback"), "the same scarf", "the other scarf"),
            (("fresh", 1, "followUp", "choices", 1, "feedback"), "Short describes the other scarf", "Short describes the same scarf"),
        ]
        for path, before, after in replacements:
            self.assertIn(before, at(DATA, path)["text"])
            self.reject(changed([*path, "text"], at(DATA, path)["text"].replace(before, after)), (path, before))
        for index, answer in [(0, "The two striped mugs are on the tray."),
                              (1, "The long red scarf hangs beside the coat.")]:
            self.reject(changed(["fresh", index, "prompt", "text"],
                                DATA["fresh"][index]["prompt"]["text"] + " " + answer),
                        (index, "complete-answer-leaked-in-construction-prompt"))

    def test_followup_keys_text_roles_and_changed_singular_meaning_are_reviewed(self):
        for task_path in [("practice",), ("fresh", 0), ("fresh", 1)]:
            task = at(DATA, task_path)
            for index in (0, 1):
                path = [*task_path, "followUp", "choices", index]
                choice = at(DATA, path)
                self.reject(changed([*path, "correct"], not choice["correct"]), (path, "flipped-key"))
                self.reject(changed([*path, "text"], "A different answer."), (path, "different-text"))
            follow_path = [*task_path, "followUp"]
            choices = task["followUp"]["choices"]
            self.reject(changed([*follow_path, "choices"], list(reversed(choices))), (task_path, "reordered-choices"))
            self.reject(changed([*follow_path, "choices"], [choices[0]]), (task_path, "missing-choice"))
            self.reject(changed([*follow_path, "prompt", "text"], "Which one is your favorite today?"), (task_path, "unrelated-question"))
            swapped = copy.deepcopy(DATA)
            modified = at(swapped, follow_path)["choices"]
            modified[0]["feedback"], modified[1]["feedback"] = modified[1]["feedback"], modified[0]["feedback"]
            self.reject(swapped, (task_path, "swapped-feedback-role"))
        self.reject(changed(["fresh", 0, "followUp", "choices", 1, "text"],
                            "The striped mugs is on the tray."), "singular-answer-contains-plural-subject")
        self.reject(changed(["fresh", 1, "followUp", "choices", 0, "text"],
                            "The red scarf hangs beside the coat."), "color-dependent-answer-to-color-hidden-question")

    def test_written_choices_cannot_claim_speech_assessment_or_independent_reading(self):
        for claim in ["I heard you read perfectly.", "We can hear you clearly.",
                      "Your reading score is one hundred.", "Your pronunciation accuracy is perfect.",
                      "You read it independently.", "You described it fluently.",
                      "A correct choice proves that you can read."]:
            self.reject(changed(["conversation", "text"], DATA["conversation"]["text"] + " " + claim), claim)

    def test_real_generator_routes_all_twenty_lines_to_all_six_guides_without_old_changes(self):
        spec = importlib.util.spec_from_file_location("guide_bank_details", ROOT / "scripts/generate-guide-bank.py")
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        voices, catalogs = module.catalogs()
        self.assertEqual({"pip", "labrador", "chase", "doraemon", "princess", "kpop"}, set(voices))
        self.assertEqual(6, len(set(voices.values())))
        expected = sentence_details_catalog(DATA)
        for guide in voices:
            self.assertEqual(expected, {cue: line for cue, line in catalogs[guide].items() if cue.startswith("details:")})
        self.assertEqual(120, sum(sum(cue.startswith("details:") for cue in bank) for bank in catalogs.values()))
        self.assertEqual(4250, sum(sum(not cue.startswith("details:") for cue in bank) for bank in catalogs.values()))


if __name__ == "__main__":
    unittest.main()
