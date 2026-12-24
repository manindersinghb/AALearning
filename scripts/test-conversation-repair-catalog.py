"""Focused offline check/plan/repair guards; no synthesis, build or network."""
import copy
import importlib.util
import json
from pathlib import Path
import re
import unittest

from conversation_repair_catalog import conversation_repair_catalog


ROOT = Path(__file__).resolve().parent.parent
DATA = json.loads((ROOT / "src/data/conversationRepair.json").read_text(encoding="utf-8-sig"))
SCENE_PATHS = (("guided",), ("fresh", 0), ("fresh", 1))


def at(data, path):
    for key in path:
        data = data[key]
    return data


def changed(path, value):
    if not path:
        return value
    data = copy.deepcopy(DATA)
    at(data, path[:-1])[path[-1]] = value
    return data


def records(item, prefix=()):
    if isinstance(item, dict):
        yield prefix
        for key, value in item.items():
            yield from records(value, prefix + (key,))
    elif isinstance(item, list):
        for key, value in enumerate(item):
            yield from records(value, prefix + (key,))


def line_paths():
    return [path for path in records(DATA) if set(at(DATA, path)) == {"cue", "text"}]


def render(turn, order):
    lookup = {tile["id"]: tile["text"] for tile in turn["tiles"]}
    return re.sub(r"\s+([.?!,])", r"\1", " ".join(lookup[key] for key in order))


def phrase_id(turn, text):
    return next(tile["id"] for tile in turn["tiles"] if tile["text"] == text)


class ConversationRepairCatalog(unittest.TestCase):
    invalid_cases = 0

    def reject(self, data, label):
        with self.subTest(mutation=label), self.assertRaises(ValueError):
            conversation_repair_catalog(data)
        type(self).invalid_cases += 1

    @classmethod
    def tearDownClass(cls):
        print(f"Check-plan-repair guard rejected {cls.invalid_cases} malformed or semantic cases.")

    def test_catalog_and_eight_meanings_per_scene_are_independent_of_source_answer_arrays(self):
        before = copy.deepcopy(DATA)
        result = conversation_repair_catalog(DATA)
        self.assertEqual(38, len(result))
        self.assertEqual(38, len(line_paths()))
        self.assertTrue(all(cue.startswith("talk2:") for cue in result))
        # These reviewed facts are deliberately repeated here, not imported
        # from the catalog or inferred from the authored acceptedOrders.
        facts = (
            ("green-box", "box", "green box", "yellow box",
             "put the card in the green box.", "put the box on the mat."),
            ("small-folder", "folder", "small folder", "large folder",
             "put the picture in the small folder.", "put the folder beside the book."),
            ("striped-tray", "tray", "striped tray", "plain tray",
             "put the paper star on the striped tray.", "put the tray beside the picture."),
        )
        for path, (identity, noun, correct, other, first, then) in zip(SCENE_PATHS, facts, strict=True):
            scene = at(DATA, path)
            self.assertEqual(identity, scene["id"])
            self.assertEqual(["check", "plan", "repair"], [turn["role"] for turn in scene["turns"]])
            expected = (
                {f"Which {noun} should I use?", f"Do you mean the {correct} or the {other}?"},
                {f"{opening} {first} {continuation} {then}"
                 for opening in ("First, I will", "First, I'll")
                 for continuation in ("Then I will", "Then I'll")},
                {f"{opening} the {correct}, not the {other}." for opening in ("I mean", "I meant")},
            )
            for turn, answers, count in zip(scene["turns"], expected, (2, 4, 2), strict=True):
                self.assertEqual(count, len(turn["acceptedOrders"]))
                self.assertEqual(answers, {render(turn, order) for order in turn["acceptedOrders"]})
                if turn["role"] != "check":
                    self.assertTrue(all(len(order) == 4 for order in turn["acceptedOrders"]))
            self.assertEqual(8, sum(len(turn["acceptedOrders"]) for turn in scene["turns"]))
        self.assertEqual(before, DATA)
        result["talk2:intro"] = "Only the detached result changes."
        self.assertNotEqual(result, conversation_repair_catalog(DATA))

    def test_incidental_title_tile_ids_and_presentation_orders_are_not_the_meaning(self):
        data = copy.deepcopy(DATA)
        data["title"] = "A useful question, a plan and a clearer message"
        for path in SCENE_PATHS:
            for turn in at(data, path)["turns"]:
                rename = {tile["id"]: f"card-{index}" for index, tile in enumerate(turn["tiles"])}
                for tile in turn["tiles"]:
                    tile["id"] = rename[tile["id"]]
                turn["tiles"].reverse()
                turn["acceptedOrders"] = [[rename[key] for key in order]
                                          for order in reversed(turn["acceptedOrders"])]
        self.assertEqual(conversation_repair_catalog(DATA), conversation_repair_catalog(data))

    def test_malformed_types_fail_as_value_errors_before_iteration_or_hashing(self):
        cases = [((), None), ((), []), ((), True), (("id",), []), (("title",), {}),
                 (("objective",), []), (("coachText",), None), (("intro",), []),
                 (("intro", "cue"), {}), (("intro", "text"), []), (("model",), []),
                 (("model", "context"), {}), (("model", "turns"), {}),
                 (("model", "turns", 0), None), (("model", "turns", 0, "role"), {}),
                 (("model", "turns", 0, "prompt"), None), (("guided",), []),
                 (("guided", "context"), "Unbound context"), (("guided", "turns"), {}),
                 (("guided", "turns", 0), []), (("guided", "turns", 0, "id"), []),
                 (("guided", "turns", 0, "tiles"), {}),
                 (("guided", "turns", 0, "tiles", 0), None),
                 (("guided", "turns", 0, "tiles", 0, "id"), []),
                 (("guided", "turns", 0, "tiles", 0, "text"), {}),
                 (("guided", "turns", 0, "acceptedOrders"), {}),
                 (("guided", "turns", 0, "acceptedOrders", 0), "not an order"),
                 (("guided", "turns", 0, "acceptedOrders", 0, 0), []),
                 (("guided", "turns", 0, "acceptedOrders", 0, 0), {}),
                 (("guided", "turns", 0, "acceptedOrders", 0, 0), True),
                 (("guided", "turns", 0, "hint", "cue"), {}),
                 (("fresh",), {}), (("fresh", 0), None), (("ending",), None)]
        for path, value in cases:
            self.reject(changed(path, value), (path, value))

    def test_every_record_rejects_unknown_and_missing_fields(self):
        for path in records(DATA):
            extra = copy.deepcopy(DATA)
            at(extra, path)["unreviewed"] = "Extra data"
            self.reject(extra, (path, "extra-field"))
            missing = copy.deepcopy(DATA)
            record = at(missing, path)
            del record[next(iter(record))]
            self.reject(missing, (path, "missing-field"))

    def test_ids_roles_scene_order_and_turn_counts_are_fixed(self):
        cases = [(("id",), "ask-clarify-explain"),
                 (("model", "turns"), DATA["model"]["turns"][:2]),
                 (("model", "turns"), list(reversed(DATA["model"]["turns"]))),
                 (("fresh",), DATA["fresh"][:1]), (("fresh",), DATA["fresh"] * 2),
                 (("fresh",), list(reversed(DATA["fresh"])))]
        for index, role in enumerate(("check", "plan", "repair")):
            cases += [(("model", "turns", index, "id"), f"model-pencil-{role}"),
                      (("model", "turns", index, "role"), "ask")]
        for path in SCENE_PATHS:
            scene = at(DATA, path)
            cases += [(path + ("id",), "foreign-scene"),
                      (path + ("turns",), scene["turns"][:2]),
                      (path + ("turns",), list(reversed(scene["turns"])))]
            for index in range(3):
                cases += [(path + ("turns", index, "id"), "foreign-turn"),
                          (path + ("turns", index, "role"), "clarify")]
        for path, value in cases:
            self.reject(changed(path, value), path)

    def test_all_38_lines_reject_wrong_cue_roles_nonordinary_or_empty_text(self):
        for path in line_paths():
            for cue in ("talk:intro", "talk2:missing", "talk2:intro", [], "talk2:bad cue"):
                if cue != at(DATA, path)["cue"]:
                    self.reject(changed(path + ("cue",), cue), (path, cue))
            for value in ("", "   ", "A.", "/m/", "[m]", "æ", "<speak>Try again.</speak>",
                          at(DATA, path)["text"] + ".", " " + at(DATA, path)["text"]):
                # All reviewed lines already end with a sentence or question;
                # a changed extra period must never masquerade as the source.
                self.reject(changed(path + ("text",), value), (path, value))

    def test_replies_reject_missing_extra_duplicate_unknown_reordered_or_wrong_tiles(self):
        for scene_path in SCENE_PATHS:
            for index in range(3):
                path = scene_path + ("turns", index)
                turn = at(DATA, path)
                orders = turn["acceptedOrders"]
                first = orders[0]
                used = {key for order in orders for key in order}
                extra = next(tile["id"] for tile in turn["tiles"] if tile["id"] not in used)
                variants = [[], orders[:-1], [[]] + orders[1:], [first[:-1]] + orders[1:],
                            [list(reversed(first))] + orders[1:], [first + [extra]] + orders[1:],
                            [first + [first[0]]] + orders[1:], [["unknown", *first[1:]]] + orders[1:],
                            [first, *orders], [first] * len(orders)]
                for value in variants:
                    self.reject(changed(path + ("acceptedOrders",), value), (path, value))
                for tile_index in range(len(turn["tiles"])):
                    tile_path = path + ("tiles", tile_index)
                    self.reject(changed(tile_path + ("id",), "bad identity"), tile_path)
                    self.reject(changed(tile_path + ("text",), "Unrelated changed phrase."), tile_path)
                self.reject(changed(path + ("tiles",), turn["tiles"][:-1]), (path, "missing-card"))
                self.reject(changed(path + ("tiles",), turn["tiles"] + [{"id": "extra-card", "text": "Tomorrow."}]),
                            (path, "orphan-card"))
                for field in ("id", "text"):
                    self.reject(changed(path + ("tiles", 1, field), turn["tiles"][0][field]),
                                (path, "duplicate", field))

    def test_first_then_order_and_repair_contrast_remain_essential(self):
        for scene_path in SCENE_PATHS:
            plan_path = scene_path + ("turns", 1)
            plan = at(DATA, plan_path)
            reversed_steps = [[order[0], order[3], order[2], order[1]] for order in plan["acceptedOrders"]]
            self.reject(changed(plan_path + ("acceptedOrders",), reversed_steps), (scene_path, "reversed-actions"))
            repair_path = scene_path + ("turns", 2)
            repair = at(DATA, repair_path)
            for orders, label in [([[order[0], order[3], order[2], order[1]]
                                   for order in repair["acceptedOrders"]], "reversed-contrast"),
                                  ([[part for part in order if part != phrase_id(repair, "not")]
                                    for order in repair["acceptedOrders"]], "missing-not"),
                                  ([repair["acceptedOrders"][0]], "omitted-i-meant"),
                                  ([repair["acceptedOrders"][1]], "omitted-i-mean")]:
                self.reject(changed(repair_path + ("acceptedOrders",), orders), (scene_path, label))
            # Preserve lengths and all phrase IDs while putting the negation
            # first. Merely finding the word 'not' is insufficient grounding.
            wrong = [[order[2], order[1], order[0], order[3]] for order in repair["acceptedOrders"]]
            self.reject(changed(repair_path + ("acceptedOrders",), wrong), (scene_path, "misplaced-not"))

    def test_source_and_answers_cannot_jointly_rewrite_the_independent_scene(self):
        for scene_path, correct, other, place, wrong_place in (
            (("guided",), "green", "yellow", "on the mat", "under the mat"),
            (("fresh", 0), "small", "large", "beside the book", "inside the book"),
            (("fresh", 1), "striped", "plain", "beside the picture", "behind the picture"),
        ):
            for before, after in ((correct, "purple"), (place, wrong_place), ("not", "and")):
                data = copy.deepcopy(DATA)
                scene = at(data, scene_path)
                # JSON-wide replacement keeps IDs/order arrays internally
                # consistent too; agreement with itself cannot prove meaning.
                rewritten = json.loads(json.dumps(scene).replace(before, after))
                at(data, scene_path[:-1])[scene_path[-1]] = rewritten
                self.reject(data, (scene_path, before, after))
            data = copy.deepcopy(DATA)
            scene = at(data, scene_path)
            encoded = json.dumps(scene).replace(correct, "temporarycontrast")
            encoded = encoded.replace(other, correct).replace("temporarycontrast", other)
            at(data, scene_path[:-1])[scene_path[-1]] = json.loads(encoded)
            self.reject(data, (scene_path, "correct-and-misheard-swap-together"))

    def test_context_resolution_and_support_reject_appended_contradictions(self):
        for path in line_paths():
            for addition in ("The other object is the right one instead.",
                             "You must apologize because you are bad."):
                self.reject(changed(path + ("text",), at(DATA, path)["text"] + " " + addition),
                            (path, addition))
        for path, addition in (
            (("model", "context"), "The grown-up already asked for the blue envelope."),
            (("guided", "context", "text"), "The grown-up has already named the green box."),
            (("fresh", 0, "context", "text"), "Use the small folder; that detail is already known."),
            (("fresh", 1, "context", "text"), "The grown-up said to use the striped tray."),
            (("guided", "turns", 1, "prompt", "text"), "Use the yellow box instead."),
            (("fresh", 0, "turns", 1, "prompt", "text"), "Put the folder beside the book before the picture goes in."),
            (("fresh", 1, "turns", 2, "prompt", "text"), "Your partner heard striped, so correct them to plain."),
            (("objective",), "Only children who say please are kind."),
            (("coachText",), "First and Then are the only grammatical English."),
            (("coachText",), "Always follow an unclear direction without asking for help."),
        ):
            self.reject(changed(path, at(DATA, path) + " " + addition), (path, addition))

    def test_written_activity_cannot_infer_hearing_reading_or_pronunciation(self):
        for claim in ("I heard you read perfectly.", "We can hear you clearly.",
                      "Your reading score is one hundred.", "Your pronunciation accuracy is perfect.",
                      "You read it independently.", "You described it fluently.",
                      "A correct choice proves that you can read."):
            for path in (("intro", "text"), ("objective",), ("coachText",)):
                self.reject(changed(path, at(DATA, path) + " " + claim), (path, claim))

    def test_real_generator_routes_228_new_bindings_and_preserves_5042_old_bindings(self):
        spec = importlib.util.spec_from_file_location("guide_bank_repair", ROOT / "scripts/generate-guide-bank.py")
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        voices, catalogs = module.catalogs()
        self.assertEqual({"pip": "am_michael", "labrador": "am_puck", "chase": "am_onyx",
                          "doraemon": "am_fenrir", "princess": "af_heart", "kpop": "af_bella"}, voices)
        expected = conversation_repair_catalog(DATA)
        for guide in voices:
            self.assertEqual(expected, {cue: text for cue, text in catalogs[guide].items()
                                        if cue.startswith("talk2:")})
            self.assertEqual(38, sum(cue.startswith("talk2:") for cue in catalogs[guide]))
        self.assertEqual(228, sum(sum(cue.startswith("talk2:") for cue in bank) for bank in catalogs.values()))
        self.assertEqual(5042, sum(sum(not cue.startswith("talk2:") for cue in bank) for bank in catalogs.values()))
        self.assertEqual(5270, sum(map(len, catalogs.values())))


if __name__ == "__main__":
    unittest.main()
