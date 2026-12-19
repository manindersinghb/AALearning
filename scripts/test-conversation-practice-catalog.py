"""Offline conversation guards; no model runtime or speech generation."""
import copy
import importlib.util
import json
from pathlib import Path
import re
import unittest
from conversation_practice_catalog import conversation_practice_catalog


ROOT = Path(__file__).resolve().parent.parent
DATA = json.loads((ROOT / "src/data/conversationPractice.json").read_text(encoding="utf-8-sig"))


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


class ConversationPracticeCatalog(unittest.TestCase):
    def test_complete_catalog_is_ordinary_text_and_returns_a_detached_dictionary(self):
        result = conversation_practice_catalog(DATA)
        self.assertEqual(38, len(result))
        self.assertTrue(all(cue.startswith("talk:") and isinstance(text, str) for cue, text in result.items()))
        result["talk:intro"] = "Only the returned catalog changed."
        self.assertNotEqual(DATA["intro"]["text"], result["talk:intro"])
        self.assertNotEqual(result, conversation_practice_catalog(DATA))

    def test_malformed_types_fail_as_value_errors_before_hashing_and_iteration(self):
        cases = [
            ([], None),
            (["id"], []),
            (["objective"], {}),
            (["coachText"], None),
            (["intro"], []),
            (["intro", "cue"], []),
            (["intro", "text"], {}),
            (["model"], []),
            (["model", "context"], []),
            (["model", "turns"], {}),
            (["model", "turns", 0], []),
            (["model", "turns", 0, "role"], {}),
            (["model", "turns", 0, "response"], None),
            (["guided"], []),
            (["guided", "context"], "Context is not a line."),
            (["guided", "turns"], {}),
            (["guided", "turns", 0], []),
            (["guided", "turns", 0, "id"], {}),
            (["guided", "turns", 0, "tiles"], {}),
            (["guided", "turns", 0, "tiles", 0], []),
            (["guided", "turns", 0, "tiles", 0, "id"], []),
            (["guided", "turns", 0, "tiles", 0, "text"], {}),
            (["guided", "turns", 0, "acceptedOrders"], {}),
            (["guided", "turns", 0, "acceptedOrders", 0], "words"),
            (["guided", "turns", 0, "acceptedOrders", 0, 0], []),
            (["guided", "turns", 0, "acceptedOrders", 0, 0], {}),
            (["guided", "turns", 0, "acceptedOrders", 0, 0], True),
            (["guided", "turns", 0, "hint", "cue"], {}),
            (["fresh"], {}),
            (["fresh", 0], []),
            (["ending"], None),
        ]
        for path, value in cases:
            with self.subTest(path=path, value=value), self.assertRaises(ValueError):
                conversation_practice_catalog(changed(path, value) if path else value)

    def test_rejects_schema_role_order_identity_count_and_blank_changes(self):
        cases = [
            (["id"], "different-conversation"),
            (["title"], "Ask and guess"),
            (["objective"], " "),
            (["coachText"], ""),
            (["model", "turns"], DATA["model"]["turns"][:2]),
            (["model", "turns", 0, "id"], "model-pencil-clarify"),
            (["model", "turns", 0, "role"], "clarify"),
            (["guided", "id"], "park-game"),
            (["guided", "turns"], DATA["guided"]["turns"][:2]),
            (["guided", "turns", 0, "id"], "library-book-clarify"),
            (["guided", "turns", 0, "role"], "explain"),
            (["fresh"], DATA["fresh"][:1]),
            (["fresh", 1, "id"], "park-game"),
            (["fresh", 0, "turns", 0, "tiles"], []),
            (["guided", "turns", 0, "tiles", 0, "id"], "bad identity"),
            (["guided", "turns", 0, "tiles", 0, "text"], "\t"),
        ]
        malformed = [changed(path, value) for path, value in cases]
        extra = copy.deepcopy(DATA)
        extra["score"] = 100
        malformed.append(extra)
        extra = copy.deepcopy(DATA)
        extra["guided"]["turns"][0]["microphone"] = True
        malformed.append(extra)
        for index, data in enumerate(malformed):
            with self.subTest(mutation=index), self.assertRaises(ValueError):
                conversation_practice_catalog(data)

    def test_rejects_incomplete_reordered_extra_duplicate_unknown_or_wrong_meaning_responses(self):
        turn = DATA["guided"]["turns"][0]
        accepted = turn["acceptedOrders"][0]
        unused = next(tile["id"] for tile in turn["tiles"] if tile["id"] not in accepted)
        unused_tile_index = next(index for index, tile in enumerate(turn["tiles"]) if tile["id"] == unused)
        first_tile_index = next(index for index, tile in enumerate(turn["tiles"]) if tile["id"] == accepted[0])
        cases = [
            (["guided", "turns", 0, "acceptedOrders"], []),
            (["guided", "turns", 0, "acceptedOrders"], [[]]),
            (["guided", "turns", 0, "acceptedOrders"], [accepted[:-1]]),
            (["guided", "turns", 0, "acceptedOrders"], [list(reversed(accepted))]),
            (["guided", "turns", 0, "acceptedOrders"], [accepted + [unused]]),
            (["guided", "turns", 0, "acceptedOrders"], [accepted + [accepted[0]]]),
            (["guided", "turns", 0, "acceptedOrders"], [accepted + ["unknown-tile"]]),
            (["guided", "turns", 0, "acceptedOrders"], [accepted, accepted]),
            (["guided", "turns", 0, "tiles", first_tile_index, "text"], "Could I borrow a tractor?"),
            (["guided", "turns", 0, "tiles", 1, "id"], turn["tiles"][0]["id"]),
            (["guided", "turns", 0, "tiles", 1, "text"], turn["tiles"][0]["text"]),
            (["guided", "turns", 0, "tiles", unused_tile_index, "id"], "renamed-unused-phrase"),
        ]
        for path, value in cases:
            with self.subTest(path=path, value=value), self.assertRaises(ValueError):
                conversation_practice_catalog(changed(path, value))
        for scene_path in (["guided"], ["fresh", 0], ["fresh", 1]):
            scene = DATA[scene_path[0]] if len(scene_path) == 1 else DATA[scene_path[0]][scene_path[1]]
            reason = scene["turns"][2]
            data = changed(scene_path + ["turns", 2, "tiles"], [
                {**tile, "text": tile["text"].replace("because", "although")}
                for tile in reason["tiles"]
            ])
            with self.subTest(scene_path=scene_path), self.assertRaises(ValueError):
                conversation_practice_catalog(data)

    def test_rejects_cross_turn_foreign_duplicate_phoneme_and_fake_hearing_cues(self):
        cases = [
            (["intro", "cue"], "reading2:intro"),
            (["ending", "cue"], "talk:intro"),
            (["model", "turns", 0, "prompt", "cue"], "talk:model:clarify:prompt"),
            (["guided", "turns", 0, "hint", "cue"], "talk:library-book:ask:explanation"),
            (["fresh", 1, "context", "cue"], "talk:park-game:context"),
            (["intro", "text"], ""),
            (["ending", "text"], "ɑ"),
            (["model", "turns", 1, "response", "text"], '<phoneme alphabet="ipa">a</phoneme>'),
            (["guided", "turns", 1, "explanation", "text"], "I heard you say the right words."),
            (["fresh", 1, "turns", 2, "explanation", "text"], "Your fluency score is perfect."),
        ]
        for path, value in cases:
            with self.subTest(path=path), self.assertRaises(ValueError):
                conversation_practice_catalog(changed(path, value))
        fresh_turn = DATA["fresh"][0]["turns"][0]
        leaked = sentence(fresh_turn, fresh_turn["acceptedOrders"][0])
        with self.assertRaises(ValueError):
            conversation_practice_catalog(changed(["model", "turns", 0, "response", "text"], leaked))

    def test_rejects_changed_scene_meaning_questions_model_and_removed_valid_detail(self):
        cases = [
            (["model", "turns", 0, "prompt", "text"], "How could you ask to keep a pencil forever?"),
            (["model", "turns", 1, "response", "text"], "The red pencil, please."),
            (["model", "turns", 2, "response", "text"], "I need it before I draw the sky."),
            (["guided", "context", "text"], "You want the red book about cars to learn about engines."),
            (["fresh", 0, "context", "text"], "Your friends are using a blue ball inside a gym."),
            (["fresh", 1, "context", "text"], "You need a small spoon to mix soup."),
            (["guided", "turns", 0, "prompt", "text"], "Tell someone what you did yesterday."),
            (["fresh", 0, "turns", 1, "prompt", "text"], "Which book would you like?"),
            (["fresh", 1, "turns", 2, "prompt", "text"], "Where is the paint tray?"),
            (["guided", "turns", 1, "acceptedOrders"], DATA["guided"]["turns"][1]["acceptedOrders"][:1]),
            (["fresh", 0, "turns", 1, "acceptedOrders"], DATA["fresh"][0]["turns"][1]["acceptedOrders"][:1]),
            (["fresh", 1, "turns", 1, "acceptedOrders"], DATA["fresh"][1]["turns"][1]["acceptedOrders"][:1]),
        ]
        for path, value in cases:
            with self.subTest(path=path), self.assertRaises(ValueError):
                conversation_practice_catalog(changed(path, value))

    def test_all_six_voices_receive_all_canonical_conversation_lines(self):
        spec = importlib.util.spec_from_file_location("guide_bank", ROOT / "scripts/generate-guide-bank.py")
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        voices, catalogs = module.catalogs()
        expected = conversation_practice_catalog(DATA)
        self.assertEqual(6, len(set(voices.values())))
        self.assertEqual(38, len(expected))
        for guide in voices:
            self.assertEqual(expected, {cue: text for cue, text in catalogs[guide].items() if cue.startswith("talk:")})


if __name__ == "__main__":
    unittest.main()
