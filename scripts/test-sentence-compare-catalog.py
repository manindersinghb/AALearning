"""Offline comparative-content guards; no synthesis, network or app build."""
import copy
import importlib.util
import json
from pathlib import Path
import unittest

from sentence_compare_catalog import sentence_compare_catalog


ROOT = Path(__file__).resolve().parent.parent
DATA = json.loads((ROOT / "src/data/sentenceCompare.json").read_text(encoding="utf-8"))


def changed(path, value):
    if not path:
        return value
    data = copy.deepcopy(DATA)
    target = at(data, path[:-1])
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


class SentenceCompareCatalog(unittest.TestCase):
    invalid_cases = 0

    def reject(self, data, label):
        with self.subTest(mutation=label), self.assertRaises(ValueError):
            sentence_compare_catalog(data)
        type(self).invalid_cases += 1

    @classmethod
    def tearDownClass(cls):
        print(f"Comparison guard rejected {cls.invalid_cases} malformed or semantic cases.")

    def test_reviewed_comparisons_and_followups_are_independent_of_source_solver(self):
        result = sentence_compare_catalog(DATA)
        self.assertEqual(20, len(result))
        self.assertEqual(20, len(list(line_paths(DATA))))
        self.assertEqual("Leo picks the longer ribbon because it reaches around the box.",
                         DATA["model"]["sentence"])
        tasks = [DATA["practice"], *DATA["fresh"]]
        self.assertEqual(["larger-bag", "shorter-box", "lighter-bags"], [task["id"] for task in tasks])
        expected = ["Nia picks the larger bag because it closes.",
                    "Ava puts the shorter box under the shelf.",
                    "These lighter bags are easier to carry."]
        for task, target in zip(tasks, expected, strict=True):
            lookup = {tile["id"]: tile["text"] for tile in task["tiles"]}
            rendered = {" ".join(lookup[key] for key in order).replace(" .", ".")
                        for order in task["acceptedOrders"]}
            self.assertEqual({target}, rendered)
        self.assertEqual([[True, False], [False, True], [True, False]],
                         [[choice["correct"] for choice in task["followUp"]["choices"]]
                          for task in tasks])
        result["compare:model"] = "Only this returned dictionary changes."
        self.assertNotEqual(result["compare:model"], DATA["model"]["narration"]["text"])

    def test_malformed_values_fail_as_value_errors_before_hashing_or_iteration(self):
        cases = [([], None), ([], []), ([], True),
                 (["id"], []), (["title"], {}), (["objective"], []),
                 (["model"], []), (["model", "narration"], {}),
                 (["model", "sentence"], None), (["practice"], []), (["fresh"], {}),
                 (["fresh", 0], None), (["conversation"], "Text only"),
                 (["practice", "id"], []), (["practice", "kind"], []),
                 (["practice", "tiles"], {}), (["practice", "tiles", 0], None),
                 (["practice", "tiles", 0, "id"], []),
                 (["practice", "tiles", 0, "text"], {}),
                 (["practice", "acceptedOrders"], {}),
                 (["practice", "acceptedOrders", 0], {}),
                 (["practice", "acceptedOrders", 0, 0], []),
                 (["practice", "followUp"], []),
                 (["practice", "followUp", "choices"], {}),
                 (["practice", "followUp", "choices", 0], None),
                 (["practice", "followUp", "choices", 0, "id"], []),
                 (["practice", "followUp", "choices", 0, "correct"], 1),
                 (["practice", "followUp", "choices", 0, "correct"], "true"),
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

    def test_fixed_model_identities_kinds_and_scenario_order_cannot_drift(self):
        for path, value in [(["id"], "compare-everything"), (["title"], "A different lesson"),
                            (["model", "sentence"], "Leo picks the shorter ribbon because it reaches around the box."),
                            (["practice", "id"], "shorter-box"), (["fresh", 0, "id"], "lighter-bags"),
                            (["practice", "kind"], "diagnostic"), (["fresh"], []),
                            (["fresh"], DATA["fresh"] * 2),
                            (["fresh"], list(reversed(DATA["fresh"]))),
                            (["model", "narration", "text"], "Leo likes a blue ribbon. Pick a pretty color.")]:
            self.reject(changed(path, value), path)
        both = copy.deepcopy(DATA)
        both["model"]["sentence"] = both["model"]["sentence"].replace("longer", "shorter")
        both["model"]["narration"]["text"] = both["model"]["narration"]["text"].replace("longer", "shorter")
        self.reject(both, "model-print-and-audio-agree-on-wrong-comparison")

    def test_each_line_has_its_exact_role_and_ordinary_sentence_text(self):
        for path in line_paths(DATA):
            for cue in ["compare:missing", "details:model", "compare:model"]:
                if at(DATA, path)["cue"] != cue:
                    self.reject(changed([*path, "cue"], cue), (path, cue))
            for value in ["", "   ", "A.", "/m/", "[m]", "æ", "<speak>Try again.</speak>"]:
                self.reject(changed([*path, "text"], value), (path, value))
            self.reject(changed([*path, "text"], " " + at(DATA, path)["text"]),
                        (path, "leading-whitespace"))

    def test_solver_rejects_missing_extra_duplicate_and_reordered_tokens(self):
        for task_path in [("practice",), ("fresh", 0), ("fresh", 1)]:
            task = at(DATA, task_path)
            order = task["acceptedOrders"][0]
            unused = next(tile["id"] for tile in task["tiles"] if tile["id"] not in order)
            for orders in [[], [order[:-1]], [list(reversed(order))], [order + [unused]],
                           [order + [order[-1]]], [["not-a-tile", *order[1:]]], [order, order]]:
                self.reject(changed([*task_path, "acceptedOrders"], orders), (task_path, orders))
            tiles = copy.deepcopy(task["tiles"])
            tiles[-1]["id"] = tiles[0]["id"]
            self.reject(changed([*task_path, "tiles"], tiles), (task_path, "duplicate-tile"))
            self.reject(changed([*task_path, "tiles"], task["tiles"][:-1]),
                        (task_path, "incomplete-inventory"))
            self.reject(changed([*task_path, "tiles"], [*task["tiles"], {"id": "unreviewed", "text": "best"}]),
                        (task_path, "unreviewed-distractor"))
        # These two paths differ only in which indistinguishable 'the' identity
        # is used. Neither a hidden identity nor a tile's position is a lesson.
        box = DATA["fresh"][0]
        self.assertEqual(2, len(box["acceptedOrders"]))
        self.reject(changed(["fresh", 0, "acceptedOrders"], box["acceptedOrders"][:1]),
                    "omitted-equivalent-the-identity-path")
        equivalent = copy.deepcopy(DATA)
        equivalent["fresh"][0]["acceptedOrders"].reverse()
        self.assertEqual(sentence_compare_catalog(DATA), sentence_compare_catalog(equivalent))

    def test_source_and_solver_cannot_mutually_change_comparison_or_agreement(self):
        cases = [(("practice",), "larger", "smaller"),
                 (("practice",), "closes", "opens"),
                 (("fresh", 0), "shorter", "taller"),
                 (("fresh", 0), "under", "over"),
                 (("fresh", 1), "lighter", "heavier"),
                 (("fresh", 1), "are", "is")]
        for task_path, before, after in cases:
            data = copy.deepcopy(DATA)
            task = at(data, task_path)
            self.assertTrue(any(tile["text"] == before for tile in task["tiles"]))
            for tile in task["tiles"]:
                if tile["text"] == before:
                    tile["text"] = after
            for role in ("prompt", "hint", "explanation"):
                task[role]["text"] = task[role]["text"].replace(before, after)
            self.reject(data, (task_path, before, after))
        for task_path in [("practice",), ("fresh", 0), ("fresh", 1)]:
            self.reject(changed([*task_path, "hint", "text"],
                                "Try any word and see what happens. You can do it."), task_path)
            self.reject(changed([*task_path, "hint"], at(DATA, [*task_path, "explanation"])),
                        (task_path, "hint-reuses-explanation-role"))

    def test_context_and_support_cannot_keep_anchors_then_add_contradictions(self):
        # All original words survive these edits. A substring-only grounding
        # check would accept the contradictions and unsupported generalizations.
        cases = [(("model", "narration"), "The blue ribbon also reaches around the box."),
                 (("model", "narration"), "It means the box, not the ribbon."),
                 (("practice", "prompt"), "The smaller bag also closes with the book inside."),
                 (("practice", "hint"), "It means Nia rather than the larger bag."),
                 (("practice", "explanation"), "The larger bag will keep the book dry."),
                 (("fresh", 0, "prompt"), "The taller box fits under the shelf too."),
                 (("fresh", 0, "hint"), "Over means the same place as under."),
                 (("fresh", 0, "explanation"), "A shorter box always holds more inside."),
                 (("fresh", 1, "prompt"), "The blue bags carry fewer supplies than the gray bags."),
                 (("fresh", 1, "hint"), "Use is for these two bags."),
                 (("fresh", 1, "explanation"), "Lighter bags are always easier for everyone to carry."),
                 (("conversation",), "Always choose whichever object is bigger.")]
        for path, extra in cases:
            self.reject(changed([*path, "text"], at(DATA, path)["text"] + " " + extra), (path, extra))
        for task_path, target in [(("practice",), "Nia picks the larger bag because it closes."),
                                  (("fresh", 0), "Ava puts the shorter box under the shelf."),
                                  (("fresh", 1), "These lighter bags are easier to carry.")]:
            self.reject(changed([*task_path, "prompt", "text"],
                                at(DATA, [*task_path, "prompt"])["text"] + " " + target),
                        (task_path, "complete-target-leaked-in-construction-prompt"))

    def test_followup_keys_questions_answers_and_feedback_roles_are_reviewed(self):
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
            self.reject(changed([*follow_path, "prompt", "text"], "Which one is your favorite today?"),
                        (task_path, "unrelated-question"))
            swapped = copy.deepcopy(DATA)
            modified = at(swapped, follow_path)["choices"]
            modified[0]["feedback"], modified[1]["feedback"] = modified[1]["feedback"], modified[0]["feedback"]
            self.reject(swapped, (task_path, "swapped-feedback-role"))
            duplicate = copy.deepcopy(DATA)
            at(duplicate, follow_path)["choices"][1]["id"] = choices[0]["id"]
            self.reject(duplicate, (task_path, "duplicate-choice-id"))

    def test_new_goal_and_singular_repair_cannot_reuse_the_old_answer(self):
        box_path = ["fresh", 0, "followUp"]
        box = at(DATA, box_path)
        self.assertEqual([False, True], [choice["correct"] for choice in box["choices"]])
        for index, claim in [(0, "The shorter box holds more inside."),
                             (1, "Keep the shorter box because it fitted under the shelf.")]:
            path = [*box_path, "choices", index, "feedback", "text"]
            self.reject(changed(path, at(DATA, path) + " " + claim), (path, claim))
        single_path = ["fresh", 1, "followUp", "choices"]
        self.assertEqual(["This lighter bag is easier to carry.", "This lighter bag are easier to carry."],
                         [choice["text"] for choice in at(DATA, single_path)])
        self.reject(changed([*single_path, 0, "text"], "These lighter bags are easier to carry."),
                    "old-plural-sentence-after-number-changes")
        self.reject(changed([*single_path, 0, "feedback", "text"],
                            at(DATA, [*single_path, 0, "feedback", "text"]) + " These matches one bag."),
                    "singular-feedback-cannot-teach-plural-demonstrative")
        bag = DATA["practice"]["followUp"]["choices"]
        self.assertEqual([True, False], [choice["correct"] for choice in bag])
        self.reject(changed(["practice", "followUp", "choices", 1, "feedback", "text"],
                            bag[1]["feedback"]["text"] + " A larger bag always keeps its contents dry."),
                    "unsupported-dryness-claim")

    def test_written_choices_cannot_claim_speech_assessment_or_independent_reading(self):
        for claim in ["I heard you read perfectly.", "We can hear you clearly.",
                      "Your reading score is one hundred.", "Your pronunciation accuracy is perfect.",
                      "You read it independently.", "You described it fluently.",
                      "A correct choice proves that you can read."]:
            for path in [("conversation", "text"), ("objective",)]:
                self.reject(changed(path, at(DATA, path) + " " + claim), (path, claim))

    def test_real_generator_routes_twenty_lines_to_six_guides_without_old_changes(self):
        spec = importlib.util.spec_from_file_location("guide_bank_compare", ROOT / "scripts/generate-guide-bank.py")
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        voices, catalogs = module.catalogs()
        self.assertEqual({"pip", "labrador", "chase", "doraemon", "princess", "kpop"}, set(voices))
        self.assertEqual(6, len(set(voices.values())))
        expected = sentence_compare_catalog(DATA)
        for guide in voices:
            self.assertEqual(expected, {cue: line for cue, line in catalogs[guide].items()
                                        if cue.startswith("compare:")})
        self.assertEqual(120, sum(sum(cue.startswith("compare:") for cue in bank)
                                  for bank in catalogs.values()))
        self.assertEqual(4922, sum(sum(not cue.startswith("compare:") for cue in bank)
                                   for bank in catalogs.values()))


if __name__ == "__main__":
    unittest.main()
