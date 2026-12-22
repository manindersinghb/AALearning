"""Offline fourth reading contract tests; no synthesis engine or build."""
import copy
import importlib.util
import json
from pathlib import Path
import unittest

from reading_short_u_catalog import reading_short_u_catalog


ROOT = Path(__file__).resolve().parent.parent
DATA = json.loads((ROOT / "src/data/readingShortU.json").read_text(encoding="utf-8"))


def changed(path, value):
    data = copy.deepcopy(DATA)
    target = data
    for key in path[:-1]:
        target = target[key]
    target[path[-1]] = value
    return data


class ReadingShortUCatalog(unittest.TestCase):
    invalid_cases = 0

    def reject(self, data, label):
        with self.subTest(mutation=label), self.assertRaises(ValueError):
            reading_short_u_catalog(data)
        type(self).invalid_cases += 1

    @classmethod
    def tearDownClass(cls):
        print(f"Fourth reading guard rejected {cls.invalid_cases} malformed or semantic cases.")

    def test_complete_catalog_has_independently_reviewed_meanings_and_returns_a_copy(self):
        result = reading_short_u_catalog(DATA)
        self.assertEqual(46, len(result))
        self.assertEqual(DATA["lines"], result)
        self.assertEqual(["u", "f", "l"], [item["letter"] for item in DATA["graphemes"]])
        self.assertEqual(
            [("sun", "middle", "u"), ("fun", "first", "f"), ("log", "first", "l")],
            [(item["word"], item["position"], item["answer"]) for item in DATA["sounds"]["rounds"]],
        )
        words = [item["word"] for item in DATA["builder"]["rounds"]]
        self.assertEqual(["sun", "fun", "fan", "fin", "fit", "lit", "lot", "log"], words)
        self.assertEqual(
            [[0], [1], [1], [2], [0], [1], [2]],
            [[index for index, (a, b) in enumerate(zip(left, right)) if a != b]
             for left, right in zip(words, words[1:])],
        )
        self.assertEqual("Where did Gus set the fan?", result["reading4:texts:gus-fan:question"])
        self.assertEqual("What did Gus hide?", result["reading4:texts:gus-lid:question"])
        self.assertEqual(
            [[("on a log", False), ("on a mat", True)], [("a lid", True), ("a fan", False)]],
            [[(choice["text"], choice["correct"]) for choice in passage["choices"]]
             for passage in DATA["texts"]["passages"]],
        )
        result["reading4:word:sun"] = "Changed the returned dictionary only."
        self.assertEqual("Sun.", DATA["lines"]["reading4:word:sun"])

    def test_malformed_types_fail_as_value_errors_before_hashing_or_iteration(self):
        cases = [
            ([], None), ([], []),
            (["lines"], []), (["lines", "reading4:sounds:intro"], {}),
            (["graphemes"], {}), (["graphemes", 0], []),
            (["graphemes", 0, "letter"], []), (["graphemes", 0, "capital"], {}),
            (["graphemes", 0, "referenceCue"], []),
            (["sounds"], []), (["sounds", "coachText"], {}),
            (["sounds", "letters"], {}), (["sounds", "rounds"], {}),
            (["sounds", "rounds", 0], []), (["sounds", "rounds", 0, "word"], {}),
            (["sounds", "rounds", 0, "choices"], {}),
            (["sounds", "rounds", 0, "choices"], ["a", ["u"], "i"]),
            (["sounds", "rounds", 0, "answer"], []),
            (["sounds", "rounds", 0, "referenceCue"], {}),
            (["sounds", "rounds", 0, "promptCue"], []),
            (["builder"], []), (["builder", "title"], {}), (["builder", "rounds"], {}),
            (["builder", "rounds", 0], []), (["builder", "rounds", 0, "word"], []),
            (["builder", "rounds", 0, "tiles"], {}),
            (["builder", "rounds", 0, "tiles"], ["s", "u", "n", ["f"]]),
            (["builder", "rounds", 0, "hintCue"], {}),
            (["texts"], []), (["texts", "introCue"], []), (["texts", "passages"], {}),
            (["texts", "passages", 0], []), (["texts", "passages", 0, "text"], []),
            (["texts", "passages", 0, "questionCue"], {}),
            (["texts", "passages", 0, "choices"], {}),
            (["texts", "passages", 0, "choices", 0], []),
            (["texts", "passages", 0, "choices", 0, "id"], {}),
            (["texts", "passages", 0, "choices", 0, "text"], []),
            (["texts", "passages", 0, "choices", 0, "correct"], 1),
            (["texts", "passages", 1, "choices", 0, "correct"], 0),
            (["texts", "passages", 0, "choices", 0, "correct"], "false"),
            (["texts", "passages", 0, "choices", 0, "feedbackCue"], {}),
        ]
        for path, value in cases:
            self.reject(changed(path, value) if path else value, (path, value))

    def test_schema_count_blank_fields_and_unit_roles_cannot_drift(self):
        cases = [
            (["graphemes"], DATA["graphemes"][:2]),
            (["sounds", "rounds"], DATA["sounds"]["rounds"][:2]),
            (["builder", "rounds"], DATA["builder"]["rounds"][:7]),
            (["texts", "passages"], DATA["texts"]["passages"][:1]),
            (["texts", "passages", 0, "choices"], DATA["texts"]["passages"][0]["choices"][:1]),
            (["sounds", "id"], "reading3-sound-links"),
            (["builder", "id"], "reading4-sound-links"),
            (["texts", "id"], "reading4-other-text"),
            (["sounds", "title"], " "), (["builder", "objective"], ""),
            (["texts", "coachText"], "\t"),
            (["lines", "reading4:builder:sun:hint"], " "),
        ]
        for path, value in cases:
            self.reject(changed(path, value), path)
        for path in ([], ["sounds", "rounds", 0], ["builder", "rounds", 0], ["texts", "passages", 0, "choices", 0]):
            data = copy.deepcopy(DATA)
            target = data
            for part in path:
                target = target[part]
            target["score"] = 100
            self.reject(data, (path, "extra-field"))

    def test_new_letter_values_positions_and_sound_choices_are_controlled(self):
        cases = [
            (["graphemes", 0, "letter"], "e"), (["graphemes", 0, "capital"], "A"),
            (["graphemes", 1, "referenceCue"], "reading4:word:fan"),
            (["sounds", "letters"], ["u", "l", "f"]),
            (["builder", "newLetters"], ["u", "f", "l", "r"]),
            (["sounds", "rounds", 0, "position"], "first"),
            (["sounds", "rounds", 0, "answer"], "a"),
            (["sounds", "rounds", 1, "answer"], "s"),
            (["sounds", "rounds", 2, "word"], "lot"),
            (["sounds", "rounds", 0, "choices"], ["i", "a", "o"]),
            (["sounds", "rounds", 0, "choices"], ["u", "u", "a"]),
            (["sounds", "rounds", 0, "choices"], ["u", "r", "a"]),
            (["sounds", "rounds", 0, "choices"], ["u", "I", "a"]),
            (["sounds", "rounds", 1, "referenceCue"], "reading4:word:fin"),
        ]
        for path, value in cases:
            self.reject(changed(path, value), path)
        same_positions = copy.deepcopy(DATA)
        for item in same_positions["sounds"]["rounds"]:
            item["choices"] = [item["answer"], *[letter for letter in item["choices"] if letter != item["answer"]]]
        self.reject(same_positions, "all-correct-sound-positions-identical")

    def test_spelling_rejects_unsolvable_foreign_repeated_tiles_and_alternate_chains(self):
        cases = [
            (["builder", "rounds", 0, "tiles"], ["s", "u", "n", "n"]),
            (["builder", "rounds", 0, "tiles"], ["s", "u", "f", "a"]),
            (["builder", "rounds", 0, "tiles"], ["s", "u", "n", "r"]),
            (["builder", "rounds", 0, "tiles"], ["s", "u", "n", "F"]),
            (["builder", "rounds", 0, "tiles"], ["s", "u", "n", "fun"]),
            (["builder", "rounds", 0, "tiles"], ["s", "u", "n"]),
            (["builder", "rounds", 0, "tiles"], ["s", "u", "n", "f", "a"]),
            (["builder", "rounds", 0, "word"], "Sun"),
            (["builder", "rounds", 0, "id"], "build-fun"),
            (["builder", "rounds", 0, "referenceCue"], "reading4:word:fun"),
            (["lines", "reading4:word:lit"], "Light."),
        ]
        for path, value in cases:
            self.reject(changed(path, value), path)
        # Valid words with introduced letters are still not the reviewed chain.
        for index, word in enumerate(("sum", "pun", "pan", "bin", "sit", "lip", "hot", "hog")):
            self.reject(changed(["builder", "rounds", index, "word"], word), (index, word))
        reordered = copy.deepcopy(DATA)
        reordered["builder"]["rounds"][4:6] = reversed(reordered["builder"]["rounds"][4:6])
        self.reject(reordered, "reordered-chain-changes-wrong-positions")

    def test_literal_text_questions_crossed_answers_and_wrong_context_are_rejected(self):
        cases = [
            (["texts", "passages", 0, "text"], "Gus had a fan. Gus set it on a log. Pam sat."),
            (["texts", "passages", 0, "text"], "Pam had a fan. Pam set it on a mat. Gus sat."),
            (["texts", "passages", 1, "text"], "Pam sat on a log. Gus hid a fan. Pam got up."),
            (["texts", "passages", 1, "text"], "Gus sat on a log. Pam hid a lid. Gus got up."),
            (["texts", "passages", 0, "text"], "Gus had a fan. Gus put it on a mat. Pam sat."),
            (["texts", "passages", 1, "text"], "Pam sat on a rug. Gus hid a lid. Pam got up."),
            (["lines", "reading4:texts:gus-fan:question"], "Where is the fan now?"),
            (["lines", "reading4:texts:gus-fan:question"], "What did Gus set on a mat?"),
            (["lines", "reading4:texts:gus-lid:question"], "What did Pam hide?"),
            (["lines", "reading4:texts:gus-lid:question"], "Where did Gus hide a lid?"),
            (["texts", "passages", 0, "choices", 0, "correct"], True),
            (["texts", "passages", 1, "choices", 0, "correct"], False),
            (["texts", "passages", 0, "choices", 1, "text"], "on a log"),
            (["texts", "passages", 1, "choices", 0, "text"], "a fan"),
            (["texts", "passages", 1, "choices", 1, "id"], "lid"),
            (["texts", "passages", 0, "choices", 0, "feedbackCue"], "reading4:texts:gus-fan:mat"),
            (["texts", "passages", 1, "questionCue"], "reading4:texts:gus-fan:question"),
            (["lines", "reading4:texts:gus-lid:lid"], "Gus hid a fan. A fan was hidden in these lines."),
            (["lines", "reading4:texts:gus-fan:log"], "Gus set the fan on a log. Look at that place."),
        ]
        for path, value in cases:
            self.reject(changed(path, value), path)
        for passage_index in (0, 1):
            reversed_answers = copy.deepcopy(DATA)
            for choice in reversed_answers["texts"]["passages"][passage_index]["choices"]:
                choice["correct"] = not choice["correct"]
            self.reject(reversed_answers, (passage_index, "reversed-answer-key"))
            swapped = copy.deepcopy(DATA)
            swapped["texts"]["passages"][passage_index]["choices"].reverse()
            self.reject(swapped, (passage_index, "changed-correct-position"))
        # Changing print and its reference together still changes the meaning.
        self_consistent = copy.deepcopy(DATA)
        replacement = "Gus had a fan. Gus set it on a log. Pam sat."
        self_consistent["texts"]["passages"][0]["text"] = replacement
        self_consistent["lines"]["reading4:texts:gus-fan:reference"] = replacement
        self.reject(self_consistent, "self-consistent-but-wrong-place-relation")

    def test_grounded_feedback_and_separate_adult_teaching_cannot_be_removed(self):
        cases = [
            (["lines", "reading4:sounds:sun:prompt"], "Which letter names the first sound in sun? Ask a grown-up."),
            (["lines", "reading4:sounds:fun:hint"], DATA["lines"]["reading4:sounds:log:hint"]),
            (["lines", "reading4:sounds:log:correct"], "This letter shows the last sound in log. Blend with your grown-up."),
            (["lines", "reading4:builder:sun:hint"], "Great work. Try some letters and see what happens."),
            (["lines", "reading4:builder:fin:hint"], "Compare fin with fan. Keep the last two letters. Change the first letter."),
            (["lines", "reading4:builder:fit:correct"], "You built fit. The first letter changed from fin."),
            (["lines", "reading4:builder:lit:correct"], "You built lit. The first letter changed from fit. Lit means dark."),
            (["lines", "reading4:texts:gus-fan:hint"], "Look at the last sentence and decide where the fan is now."),
            (["lines", "reading4:texts:gus-lid:hint"], "Find Pam in the first sentence and name her object."),
            (["lines", "reading4:texts:intro"], "Read the lines. Every word is a regular CVC decoding target."),
        ]
        for path, value in cases:
            self.reject(changed(path, value), path)
        # Every detailed support paragraph must keep its independent grounding.
        for unit in ("sounds", "builder", "texts"):
            self.reject(changed([unit, "coachText"], "Ask a grown-up to help and try again."), (unit, "removed-support"))
        replacements = [
            ("sounds", "u represents /ʌ/", "u represents /u/"),
            ("sounds", "f represents /f/", "f represents /v/"),
            ("sounds", "l represents /l/", "l represents /r/"),
            ("sounds", "Do not add uh or say a letter name", "Add uh or say a letter name"),
            ("sounds", "not isolated phonemes", "isolated phonemes"),
            ("sounds", "not a model of final l", "also a model of final l"),
            ("sounds", "without asking a child to change their home accent", "asking a child to change their home accent"),
            ("builder", "lit means made bright", "lit means made dark"),
            ("builder", "use an electric lamp or a picture, not a flame activity", "use a flame activity"),
            ("builder", "a lot means a large amount", "a lot means a tiny amount"),
            ("builder", "log's vowel varies among American speakers", "log's vowel never varies among American speakers"),
            ("builder", "not evidence of unseen decoding", "evidence of unseen decoding"),
            ("texts", "capital G and P to lowercase g and p", "capital G and P to lowercase q and d"),
            ("texts", "had as possessed earlier", "had as possesses now"),
            ("texts", "hid as the past of hide and sat as the past of sit", "hid as the present of hide and sat as the present of sit"),
            ("texts", "set means placed; in the first scene it refers to the fan", "set means placed; in the first scene it refers to the mat"),
            ("texts", "Got up here means stood after sitting", "Got up here means sat after standing"),
            ("texts", "On, it and up are two-sound VC words", "On, it and up are three-sound CVC words"),
            ("texts", "article a is separately modeled in a whole phrase such as a cup", "article a needs no separate modeling"),
            ("texts", "not the short-a sound from hat or the letter name", "the short-a sound from hat or the letter name"),
            ("texts", "It is not a CVC decoding target", "It is a CVC decoding target"),
            ("texts", "Connected had can reduce", "Connected had never reduces"),
            ("texts", "the written t can sound different in natural American speech", "the written t always sounds the same in natural American speech"),
            ("texts", "without revealing either answer or connecting the fan to its place", "revealing both answers and connecting the fan to its place"),
            ("texts", "A correct choice does not show independent reading", "A correct choice shows independent reading"),
            ("texts", "listening to a reference does not measure decoding, speech or fluency", "listening to a reference measures decoding, speech and fluency"),
            ("texts", "do not infer where the fan still is or where the lid was hidden", "infer where the fan still is and where the lid was hidden"),
        ]
        for unit, before, after in replacements:
            self.assertIn(before, DATA[unit]["coachText"])
            self.reject(changed([unit, "coachText"], DATA[unit]["coachText"].replace(before, after)), (unit, before))
        # Preserve each target and letter-change statement while falsifying the
        # vocabulary meaning. A valid tile solution cannot catch these errors.
        meanings = [
            ("sun", "light and warmth", "darkness and cold"),
            ("fun", "Fun is enjoyment", "Fun is misery"),
            ("fan", "something that moves air", "something that stops every breeze"),
            ("fin", "helps a fish move through water", "helps a bird fly through air"),
            ("fit", "the right size", "the wrong size"),
            ("lit", "it made the room bright", "it made the room dark"),
            ("lot", "a large amount", "a tiny amount"),
            ("log", "a thick piece of wood from a tree", "a soft piece of cloth"),
        ]
        for word, before, after in meanings:
            cue = f"reading4:builder:{word}:correct"
            self.assertIn(before, DATA["lines"][cue])
            self.reject(changed(["lines", cue], DATA["lines"][cue].replace(before, after)), (word, "false-meaning"))
        for claim in ("I heard you read perfectly.", "Your reading score is one hundred.", "You read it independently."):
            self.reject(changed(["lines", "reading4:builder:sun:correct"], DATA["lines"]["reading4:builder:sun:correct"] + " " + claim), claim)
        supported = changed(["lines", "reading4:builder:sun:hint"], DATA["lines"]["reading4:builder:sun:hint"] + " Take your time.")
        self.assertEqual(46, len(reading_short_u_catalog(supported)))

    def test_missing_cross_role_foreign_orphan_and_nonordinary_audio_is_rejected(self):
        cases = [
            (["sounds", "introCue"], "reading4:sounds:missing"),
            (["builder", "rounds", 0, "hintCue"], "reading4:builder:sun:correct"),
            (["sounds", "rounds", 0, "correctCue"], "reading4:sounds:log:correct"),
            (["texts", "passages", 0, "referenceCue"], "reading4:texts:gus-lid:reference"),
            (["lines", "reading4:word:sun"], "S."),
            (["lines", "reading4:word:sun"], "Sun"),
            (["lines", "reading4:sounds:sun:hint"], "ʌ"),
            (["lines", "reading4:sounds:sun:hint"], "/u/"),
            (["lines", "reading4:sounds:sun:hint"], "[u]"),
            (["lines", "reading4:sounds:sun:hint"], '<phoneme alphabet="ipa">u</phoneme>'),
            (["lines", "reading4:sounds:sun:hint"], "U."),
        ]
        for path, value in cases:
            self.reject(changed(path, value), path)
        for key in ("reading3:word:sun", "reading4:unused:reference", 123):
            foreign = copy.deepcopy(DATA)
            foreign["lines"][key] = foreign["lines"].pop("reading4:word:sun")
            self.reject(foreign, ("replacement-key", key))
        orphan = copy.deepcopy(DATA)
        orphan["lines"]["reading4:unused:reference"] = "An unused ordinary line."
        self.reject(orphan, "extra-orphan-line")
        missing = copy.deepcopy(DATA)
        del missing["lines"]["reading4:word:sun"]
        self.reject(missing, "missing-reference-line")

    def test_actual_generator_routes_the_complete_catalog_to_all_six_guide_voices(self):
        spec = importlib.util.spec_from_file_location("guide_bank", ROOT / "scripts/generate-guide-bank.py")
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        voices, catalogs = module.catalogs()
        self.assertEqual({"pip", "labrador", "chase", "doraemon", "princess", "kpop"}, set(voices))
        self.assertEqual(6, len(set(voices.values())))
        expected = reading_short_u_catalog(DATA)
        for guide in voices:
            self.assertEqual(expected, {cue: line for cue, line in catalogs[guide].items() if cue.startswith("reading4:")})
        self.assertEqual(276, sum(sum(cue.startswith("reading4:") for cue in catalog) for catalog in catalogs.values()))
        self.assertEqual(4370, sum(sum(not cue.startswith("reading4:") for cue in catalog) for catalog in catalogs.values()))


if __name__ == "__main__":
    unittest.main()
