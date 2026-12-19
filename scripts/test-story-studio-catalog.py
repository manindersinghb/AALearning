"""Offline story-expression contract guards; no speech runtime or generation."""
import copy
import importlib.util
import json
from pathlib import Path
import re
import unittest
from story_studio_catalog import story_studio_catalog


ROOT = Path(__file__).resolve().parent.parent
DATA = json.loads((ROOT / "src/data/storyStudio.json").read_text(encoding="utf-8-sig"))


def changed(path, value):
    data = copy.deepcopy(DATA)
    target = data
    for key in path[:-1]:
        target = target[key]
    target[path[-1]] = value
    return data


def sentence(turn, order):
    tiles = {tile["id"]: tile["text"] for tile in turn["tiles"]}
    return re.sub(r"\s+([.?!,])", r"\1", " ".join(tiles[part] for part in order))


class StoryStudioCatalog(unittest.TestCase):
    def test_complete_catalog_is_ordinary_text_detached_and_nonmutating(self):
        before = copy.deepcopy(DATA)
        result = story_studio_catalog(DATA)
        self.assertEqual(42, len(result))
        self.assertTrue(all(cue.startswith("storylab:") and isinstance(text, str) for cue, text in result.items()))
        self.assertEqual(DATA["model"]["story"]["text"], result["storylab:model:story"])
        result["storylab:intro"] = "Only the returned dictionary changed."
        self.assertNotEqual(result, story_studio_catalog(DATA))
        self.assertEqual(before, DATA)

    def test_malformed_types_are_value_errors_before_hashing_or_iteration(self):
        cases = [
            ([], None), ([], []), (["id"], []), (["title"], {}),
            (["objective"], {}), (["adultSupport"], None),
            (["intro"], []), (["intro", "cue"], []), (["intro", "text"], {}),
            (["model"], []), (["model", "id"], []), (["model", "title"], {}),
            (["model", "story"], None), (["model", "turns"], {}),
            (["model", "turns", 0], []), (["model", "turns", 0, "id"], {}),
            (["model", "turns", 0, "role"], []), (["model", "turns", 0, "response"], None),
            (["guided"], []), (["guided", "id"], []), (["guided", "title"], []),
            (["guided", "story"], "Not a line"), (["guided", "transfer"], {}),
            (["guided", "turns"], {}), (["guided", "turns", 0], []),
            (["guided", "turns", 0, "id"], {}), (["guided", "turns", 0, "role"], []),
            (["guided", "turns", 0, "tiles"], {}), (["guided", "turns", 0, "tiles", 0], []),
            (["guided", "turns", 0, "tiles", 0, "id"], []),
            (["guided", "turns", 0, "tiles", 0, "text"], {}),
            (["guided", "turns", 0, "acceptedOrders"], {}),
            (["guided", "turns", 0, "acceptedOrders", 0], "words"),
            (["guided", "turns", 0, "acceptedOrders", 0, 0], []),
            (["guided", "turns", 0, "acceptedOrders", 0, 0], {}),
            (["guided", "turns", 0, "acceptedOrders", 0, 0], True),
            (["fresh"], {}), (["fresh", 0], []), (["ending"], None),
        ]
        for path, value in cases:
            with self.subTest(path=path, value=value), self.assertRaises(ValueError):
                story_studio_catalog(changed(path, value) if path else value)

    def test_rejects_changed_schema_id_role_count_and_empty_text(self):
        cases = [
            (["id"], "different-story-unit"), (["title"], "Read with a score"),
            (["objective"], " "), (["adultSupport"], ""), (["model", "id"], "rolling-crayons"),
            (["model", "title"], ""), (["model", "turns"], DATA["model"]["turns"][:2]),
            (["model", "turns", 0, "id"], "model-rainy-drawing-transfer"),
            (["model", "turns", 0, "role"], "transfer"),
            (["guided", "id"], "thirsty-plant"), (["guided", "title"], ""),
            (["guided", "turns"], DATA["guided"]["turns"][:2]),
            (["guided", "turns", 0, "id"], "rolling-crayons-explain"),
            (["guided", "turns", 0, "role"], "explain"),
            (["fresh"], DATA["fresh"][:1]), (["fresh", 1, "id"], "thirsty-plant"),
            (["fresh", 0, "turns", 0, "tiles"], []),
            (["guided", "turns", 0, "tiles", 0, "id"], "bad identity"),
            (["guided", "turns", 0, "tiles", 0, "text"], "\t"),
        ]
        malformed = [changed(path, value) for path, value in cases]
        for path, key in (([], "score"), (["model"], "recording"), (["guided", "turns", 0], "microphone")):
            item = copy.deepcopy(DATA)
            target = item
            for part in path:
                target = target[part]
            target[key] = True
            malformed.append(item)
        missing = copy.deepcopy(DATA)
        del missing["guided"]["transfer"]
        malformed.append(missing)
        for index, data in enumerate(malformed):
            with self.subTest(mutation=index), self.assertRaises(ValueError):
                story_studio_catalog(data)

    def test_rejects_incomplete_reordered_extra_repeated_unknown_or_changed_replies(self):
        turn = DATA["guided"]["turns"][0]
        accepted = turn["acceptedOrders"][0]
        extra_index = next(i for i, tile in enumerate(turn["tiles"]) if tile["id"] == "extra")
        first_index = next(i for i, tile in enumerate(turn["tiles"]) if tile["id"] == accepted[0])
        cases = [
            (["guided", "turns", 0, "acceptedOrders"], []),
            (["guided", "turns", 0, "acceptedOrders"], [[]]),
            (["guided", "turns", 0, "acceptedOrders"], [accepted[:-1]]),
            (["guided", "turns", 0, "acceptedOrders"], [list(reversed(accepted))]),
            (["guided", "turns", 0, "acceptedOrders"], [accepted + ["extra"]]),
            (["guided", "turns", 0, "acceptedOrders"], [accepted + [accepted[0]]]),
            (["guided", "turns", 0, "acceptedOrders"], [accepted + ["unknown-card"]]),
            (["guided", "turns", 0, "acceptedOrders"], [accepted, accepted]),
            (["guided", "turns", 0, "tiles", first_index, "text"], "A completely unrelated event happened."),
            (["guided", "turns", 0, "tiles", 1, "id"], turn["tiles"][0]["id"]),
            (["guided", "turns", 0, "tiles", 1, "text"], turn["tiles"][0]["text"]),
            (["guided", "turns", 0, "tiles", extra_index, "id"], "renamed-unused-card"),
        ]
        for path, value in cases:
            with self.subTest(path=path, value=value), self.assertRaises(ValueError):
                story_studio_catalog(changed(path, value))

    def test_changed_situation_keeps_two_matching_action_reason_options(self):
        for scene_path in (["guided"], ["fresh", 0], ["fresh", 1]):
            scene = DATA[scene_path[0]] if len(scene_path) == 1 else DATA[scene_path[0]][scene_path[1]]
            transfer = scene["turns"][2]
            orders = transfer["acceptedOrders"]
            replies = [sentence(transfer, order) for order in orders]
            self.assertGreaterEqual(len(replies), 2)
            self.assertTrue(all(" because " in reply for reply in replies))
            self.assertNotEqual(scene["story"]["text"], scene["transfer"]["text"])
            malformed = [
                changed(scene_path + ["turns", 2, "acceptedOrders"], orders[:1]),
                changed(scene_path + ["transfer"], {**scene["transfer"], "text": scene["story"]["text"]}),
                changed(scene_path + ["turns", 2, "tiles"], [{**tile, "text": tile["text"].replace("because", "although")} for tile in transfer["tiles"]]),
            ]
            # Mix a valid action with the other solution's reason. Both parts
            # are grammatical, but the authored pair no longer fits together.
            tiles = {tile["id"]: tile["text"] for tile in transfer["tiles"]}
            split = [next(i for i, part in enumerate(order) if tiles[part] == "because") for order in orders[:2]]
            mixed = orders[0][:split[0] + 1] + orders[1][split[1] + 1:]
            malformed.append(changed(scene_path + ["turns", 2, "acceptedOrders"], [orders[0], mixed]))
            for index, data in enumerate(malformed):
                with self.subTest(scene=scene["id"], mutation=index), self.assertRaises(ValueError):
                    story_studio_catalog(data)

    def test_rejects_changed_story_causes_questions_or_model_meanings(self):
        cases = [
            (["model", "story", "text"], "There was no problem. Nothing changed. Everyone went home."),
            (["model", "turns", 0, "prompt", "text"], "Which word names a color?"),
            (["model", "turns", 1, "response", "text"], "It happened because someone was hungry."),
            (["guided", "story", "text"], "The crayons never moved. A box was not needed. Nothing happened."),
            (["guided", "transfer", "text"], "The same open box is available; repeat the story."),
            (["fresh", 0, "story", "text"], "The plant has wet soil and needs extra water. Water it again. It grows."),
            (["fresh", 1, "transfer", "text"], "The blocks are loose and no finished tower must be preserved."),
            (["guided", "turns", 0, "prompt", "text"], "Put these cards in any order."),
            (["fresh", 0, "turns", 1, "prompt", "text"], "Which character is oldest?"),
            (["fresh", 1, "turns", 2, "prompt", "text"], "How can you knock down the tower?"),
        ]
        for path, value in cases:
            with self.subTest(path=path), self.assertRaises(ValueError):
                story_studio_catalog(changed(path, value))
        for scene_path in (["guided"], ["fresh", 0], ["fresh", 1]):
            scene = DATA[scene_path[0]] if len(scene_path) == 1 else DATA[scene_path[0]][scene_path[1]]
            reason = scene["turns"][1]
            changed_tiles = [{**tile, "text": tile["text"].replace("because", "after")} for tile in reason["tiles"]]
            with self.subTest(scene=scene["id"]), self.assertRaises(ValueError):
                story_studio_catalog(changed(scene_path + ["turns", 1, "tiles"], changed_tiles))

    def test_rejects_cross_turn_duplicate_phoneme_markup_and_hearing_claims(self):
        cases = [
            (["intro", "cue"], "talk:intro"), (["ending", "cue"], "storylab:intro"),
            (["model", "story", "cue"], "storylab:rolling-crayons:story"),
            (["model", "turns", 0, "prompt", "cue"], "storylab:model:transfer:prompt"),
            (["guided", "turns", 0, "hint", "cue"], "storylab:rolling-crayons:retell:explanation"),
            (["fresh", 1, "transfer", "cue"], "storylab:thirsty-plant:transfer"),
            (["intro", "text"], ""), (["ending", "text"], "ɑ"),
            (["model", "turns", 0, "response", "text"], '<phoneme alphabet="ipa">a</phoneme>'),
            (["guided", "turns", 0, "explanation", "text"], "I heard you tell the story."),
            (["fresh", 0, "turns", 1, "hint", "text"], "Your fluency score is perfect."),
            (["ending", "text"], "You read independently."),
        ]
        for path, value in cases:
            with self.subTest(path=path), self.assertRaises(ValueError):
                story_studio_catalog(changed(path, value))

    def test_all_six_guide_catalogs_include_all_canonical_story_lines(self):
        spec = importlib.util.spec_from_file_location("guide_bank", ROOT / "scripts/generate-guide-bank.py")
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        voices, catalogs = module.catalogs()
        expected = story_studio_catalog(DATA)
        self.assertEqual(6, len(set(voices.values())))
        self.assertEqual(42, len(expected))
        for guide in voices:
            self.assertEqual(expected, {cue: text for cue, text in catalogs[guide].items() if cue.startswith("storylab:")})


if __name__ == "__main__":
    unittest.main()
