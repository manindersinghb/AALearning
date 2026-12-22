"""Offline third reading contract tests; no engine, generation or build."""
import copy
import importlib.util
import json
from pathlib import Path
import unittest

from reading_next_catalog import reading_next_catalog


ROOT = Path(__file__).resolve().parent.parent
DATA = json.loads((ROOT / "src/data/readingNext.json").read_text(encoding="utf-8"))


def changed(path, value):
    data = copy.deepcopy(DATA)
    target = data
    for key in path[:-1]:
        target = target[key]
    target[path[-1]] = value
    return data


class ReadingNextCatalog(unittest.TestCase):
    invalid_cases = 0

    def reject(self, data, label):
        with self.subTest(mutation=label), self.assertRaises(ValueError):
            reading_next_catalog(data)
        type(self).invalid_cases += 1

    @classmethod
    def tearDownClass(cls):
        print(f"Third reading guard rejected {cls.invalid_cases} malformed or semantic cases.")

    def test_complete_catalog_has_independently_reviewed_meanings_and_returns_a_copy(self):
        result = reading_next_catalog(DATA)
        self.assertEqual(46, len(result))
        self.assertEqual(DATA["lines"], result)
        self.assertEqual(["e", "b", "h"], [item["letter"] for item in DATA["graphemes"]])
        self.assertEqual(
            [("pen", "middle", "e"), ("bin", "first", "b"), ("hat", "first", "h")],
            [(item["word"], item["position"], item["answer"]) for item in DATA["sounds"]["rounds"]],
        )
        words = [item["word"] for item in DATA["builder"]["rounds"]]
        self.assertEqual(["hen", "pen", "pin", "bin", "bit", "bat", "hat", "had"], words)
        self.assertEqual(
            [[0], [1], [0], [2], [1], [0], [2]],
            [[index for index, (a, b) in enumerate(zip(left, right)) if a != b]
             for left, right in zip(words, words[1:])],
        )
        self.assertEqual("Who had a hat?", result["reading3:texts:ben-pen:question"])
        self.assertEqual("What did Ben hide?", result["reading3:texts:pam-hid:question"])
        self.assertEqual(
            [[("Pam", True), ("Ben", False)], [("a hat", False), ("a pen", True)]],
            [[(choice["text"], choice["correct"]) for choice in passage["choices"]]
             for passage in DATA["texts"]["passages"]],
        )
        result["reading3:word:hen"] = "Changed the returned dictionary only."
        self.assertEqual("Hen.", DATA["lines"]["reading3:word:hen"])

    def test_malformed_types_fail_as_value_errors_before_hashing_or_iteration(self):
        cases = [
            ([], None), ([], []),
            (["lines"], []), (["lines", "reading3:sounds:intro"], {}),
            (["graphemes"], {}), (["graphemes", 0], []),
            (["graphemes", 0, "letter"], []), (["graphemes", 0, "capital"], {}),
            (["graphemes", 0, "referenceCue"], []),
            (["sounds"], []), (["sounds", "coachText"], {}),
            (["sounds", "letters"], {}), (["sounds", "rounds"], {}),
            (["sounds", "rounds", 0], []), (["sounds", "rounds", 0, "word"], {}),
            (["sounds", "rounds", 0, "choices"], {}),
            (["sounds", "rounds", 0, "choices"], ["i", ["e"], "a"]),
            (["sounds", "rounds", 0, "answer"], []),
            (["sounds", "rounds", 0, "referenceCue"], {}),
            (["sounds", "rounds", 0, "promptCue"], []),
            (["builder"], []), (["builder", "title"], {}), (["builder", "rounds"], {}),
            (["builder", "rounds", 0], []), (["builder", "rounds", 0, "word"], []),
            (["builder", "rounds", 0, "tiles"], {}),
            (["builder", "rounds", 0, "tiles"], ["h", "e", "n", ["b"]]),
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
            (["texts", "passages", 0, "choices", 0, "correct"], "true"),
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
            (["sounds", "id"], "reading2-sound-links"),
            (["builder", "id"], "reading3-sound-links"),
            (["texts", "id"], "reading3-other-text"),
            (["sounds", "title"], " "), (["builder", "objective"], ""),
            (["texts", "coachText"], "\t"),
            (["lines", "reading3:builder:hen:hint"], " "),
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
            (["graphemes", 0, "letter"], "u"), (["graphemes", 0, "capital"], "A"),
            (["graphemes", 1, "referenceCue"], "reading3:word:pin"),
            (["sounds", "letters"], ["e", "h", "b"]),
            (["builder", "newLetters"], ["e", "b", "h", "u"]),
            (["sounds", "rounds", 0, "position"], "first"),
            (["sounds", "rounds", 0, "answer"], "i"),
            (["sounds", "rounds", 1, "answer"], "p"),
            (["sounds", "rounds", 2, "word"], "had"),
            (["sounds", "rounds", 0, "choices"], ["i", "a", "o"]),
            (["sounds", "rounds", 0, "choices"], ["e", "e", "a"]),
            (["sounds", "rounds", 0, "choices"], ["e", "u", "a"]),
            (["sounds", "rounds", 0, "choices"], ["e", "I", "a"]),
            (["sounds", "rounds", 1, "referenceCue"], "reading3:word:bit"),
        ]
        for path, value in cases:
            self.reject(changed(path, value), path)
        same_positions = copy.deepcopy(DATA)
        for item in same_positions["sounds"]["rounds"]:
            item["choices"] = [item["answer"], *[letter for letter in item["choices"] if letter != item["answer"]]]
        self.reject(same_positions, "all-correct-sound-positions-identical")

    def test_spelling_rejects_unsolvable_foreign_repeated_tiles_and_alternate_chains(self):
        cases = [
            (["builder", "rounds", 0, "tiles"], ["h", "e", "n", "n"]),
            (["builder", "rounds", 0, "tiles"], ["h", "e", "b", "a"]),
            (["builder", "rounds", 0, "tiles"], ["h", "e", "n", "u"]),
            (["builder", "rounds", 0, "tiles"], ["h", "e", "n", "B"]),
            (["builder", "rounds", 0, "tiles"], ["h", "e", "n", "bin"]),
            (["builder", "rounds", 0, "tiles"], ["h", "e", "n"]),
            (["builder", "rounds", 0, "tiles"], ["h", "e", "n", "b", "a"]),
            (["builder", "rounds", 0, "word"], "Ben"),
            (["builder", "rounds", 0, "id"], "build-hat"),
            (["builder", "rounds", 0, "referenceCue"], "reading3:word:hat"),
            (["lines", "reading3:word:had"], "Hide."),
        ]
        for path, value in cases:
            self.reject(changed(path, value), path)
        # These are all spellings within the introduced fourteen letters. Even
        # a plausible alternative cannot silently replace the reviewed chain.
        for index, word in enumerate(("ben", "pet", "pan", "ban", "bot", "bad", "ham", "dad")):
            self.reject(changed(["builder", "rounds", index, "word"], word), (index, word))
        reordered = copy.deepcopy(DATA)
        reordered["builder"]["rounds"][4:6] = reversed(reordered["builder"]["rounds"][4:6])
        self.reject(reordered, "reordered-chain-changes-wrong-positions")

    def test_literal_text_questions_crossed_answers_and_wrong_context_are_rejected(self):
        cases = [
            (["texts", "passages", 0, "text"], "Ben had a hat. Pam had a pen. Ben sat."),
            (["texts", "passages", 0, "text"], "Ben hid a pen. Pam had a hat. Ben sat."),
            (["texts", "passages", 1, "text"], "Pam hid a pen. Ben hid a hat. Pam sat."),
            (["texts", "passages", 1, "text"], "Pam hid a hat. Ben hid a pen. Ben sat."),
            (["texts", "passages", 0, "text"], "Ben had a pen. Pam had a hat. Ben can sit."),
            (["texts", "passages", 0, "text"], "Ben had a pet. Pam had a hat. Ben sat."),
            (["lines", "reading3:texts:ben-pen:question"], "Who has a hat now?"),
            (["lines", "reading3:texts:ben-pen:question"], "Who had a pen?"),
            (["lines", "reading3:texts:pam-hid:question"], "What did Pam hide?"),
            (["lines", "reading3:texts:pam-hid:question"], "Where did Ben hide a pen?"),
            (["texts", "passages", 0, "choices", 1, "correct"], True),
            (["texts", "passages", 1, "choices", 1, "correct"], False),
            (["texts", "passages", 0, "choices", 0, "text"], "Ben"),
            (["texts", "passages", 1, "choices", 1, "text"], "a hat"),
            (["texts", "passages", 1, "choices", 0, "id"], "pen"),
            (["texts", "passages", 0, "choices", 0, "feedbackCue"], "reading3:texts:ben-pen:ben"),
            (["texts", "passages", 1, "questionCue"], "reading3:texts:ben-pen:question"),
            (["lines", "reading3:texts:pam-hid:pen"], DATA["lines"]["reading3:texts:ben-pen:pam"]),
            (["lines", "reading3:texts:pam-hid:hat"], "Ben hid a hat. That is what Ben hid in these lines."),
            (["lines", "reading3:texts:ben-pen:ben"], "Ben had a hat in these lines. Look at his hat."),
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
        # Updating print and its reference together still changes the meaning.
        self_consistent = copy.deepcopy(DATA)
        replacement = "Ben had a hat. Pam had a pen. Ben sat."
        self_consistent["texts"]["passages"][0]["text"] = replacement
        self_consistent["lines"]["reading3:texts:ben-pen:reference"] = replacement
        self.reject(self_consistent, "self-consistent-but-wrong-possession-relation")

    def test_grounded_feedback_and_separate_adult_teaching_cannot_be_removed(self):
        cases = [
            (["lines", "reading3:sounds:pen:prompt"], "Which letter names the first sound in pen? Ask a grown-up."),
            (["lines", "reading3:sounds:bin:hint"], DATA["lines"]["reading3:sounds:hat:hint"]),
            (["lines", "reading3:sounds:hat:correct"], "This letter shows the last sound in hat. Blend with your grown-up."),
            (["lines", "reading3:builder:hen:hint"], "Great work. Try some letters and see what happens."),
            (["lines", "reading3:builder:pin:hint"], "Compare pin with pen. Keep the last two letters. Change the first letter."),
            (["lines", "reading3:builder:bit:correct"], "You built bit. The first letter changed from bin."),
            (["lines", "reading3:builder:had:correct"], "You built had. The last letter changed from hat. Had means holding something now."),
            (["lines", "reading3:texts:ben-pen:hint"], "Look at the first sentence and choose the person who has a hat now."),
            (["lines", "reading3:texts:pam-hid:hint"], "Find Pam in the first sentence and name her object."),
            (["lines", "reading3:texts:intro"], "Read the lines. All the words are regular short-vowel decoding targets."),
        ]
        for path, value in cases:
            self.reject(changed(path, value), path)
        replacements = [
            ("sounds", "e represents /ɛ/", "e represents /ɪ/"),
            ("sounds", "b represents /b/", "b represents /p/"),
            ("sounds", "h represents /h/", "h represents /g/"),
            ("sounds", "without an added uh", "with an added uh"),
            ("sounds", "not isolated phonemes", "isolated phonemes"),
            ("sounds", "do not ask a child to change their home accent", "ask a child to change their home accent"),
            ("builder", "had means possessed earlier", "had means possesses now"),
            ("builder", "connected had can reduce", "connected had cannot reduce"),
            ("builder", "not evidence that the child decoded an unseen word", "evidence that the child decoded an unseen word"),
            ("texts", "capital B and P to lowercase b and p", "capital B and P to lowercase d and q"),
            ("texts", "hid as the past of hide and sat as the past of sit", "hid as the present of hide and sat as the present of sit"),
            ("texts", "article a is separately modeled in the whole phrase a hat", "article a needs no separate introduction"),
            ("texts", "not the short-a sound from hat or the letter name", "the short-a sound from hat or the letter name"),
            ("texts", "Connected had can reduce too", "Connected had never reduces"),
            ("texts", "without revealing either answer", "revealing both answers"),
            ("texts", "not a CVC decoding target", "a regular CVC decoding target"),
            ("texts", "A correct choice does not show independent reading", "A correct choice shows independent reading"),
            ("texts", "listening to a reference does not measure decoding, speech or fluency", "listening to a reference measures decoding, speech and fluency"),
            ("texts", "Respect home accents, including a pen/pin merger", "Correct a pen/pin merger"),
        ]
        for unit, before, after in replacements:
            self.assertIn(before, DATA[unit]["coachText"])
            self.reject(changed([unit, "coachText"], DATA[unit]["coachText"].replace(before, after)), (unit, before))
        for claim in ("I heard you read perfectly.", "Your reading score is one hundred.", "You read it independently."):
            self.reject(changed(["lines", "reading3:builder:hen:correct"], DATA["lines"]["reading3:builder:hen:correct"] + " " + claim), claim)
        # Keep wording flexible once its truthful supporting explanation remains.
        supported = changed(["lines", "reading3:builder:hen:hint"], DATA["lines"]["reading3:builder:hen:hint"] + " Take your time.")
        self.assertEqual(46, len(reading_next_catalog(supported)))

    def test_missing_cross_role_foreign_orphan_and_nonordinary_audio_is_rejected(self):
        cases = [
            (["sounds", "introCue"], "reading3:sounds:missing"),
            (["builder", "rounds", 0, "hintCue"], "reading3:builder:hen:correct"),
            (["sounds", "rounds", 0, "correctCue"], "reading3:sounds:hat:correct"),
            (["texts", "passages", 0, "referenceCue"], "reading3:texts:pam-hid:reference"),
            (["lines", "reading3:word:hen"], "H."),
            (["lines", "reading3:word:hen"], "Hen"),
            (["lines", "reading3:sounds:pen:hint"], "ɛ"),
            (["lines", "reading3:sounds:pen:hint"], "/e/"),
            (["lines", "reading3:sounds:pen:hint"], "[e]"),
            (["lines", "reading3:sounds:pen:hint"], '<phoneme alphabet="ipa">e</phoneme>'),
            (["lines", "reading3:sounds:pen:hint"], "E."),
        ]
        for path, value in cases:
            self.reject(changed(path, value), path)
        for key in ("reading2:word:hen", "reading3:unused:reference", 123):
            foreign = copy.deepcopy(DATA)
            foreign["lines"][key] = foreign["lines"].pop("reading3:word:hen")
            self.reject(foreign, ("replacement-key", key))
        orphan = copy.deepcopy(DATA)
        orphan["lines"]["reading3:unused:reference"] = "An unused ordinary line."
        self.reject(orphan, "extra-orphan-line")
        missing = copy.deepcopy(DATA)
        del missing["lines"]["reading3:word:hen"]
        self.reject(missing, "missing-reference-line")

    def test_actual_generator_routes_the_complete_catalog_to_all_six_guide_voices(self):
        spec = importlib.util.spec_from_file_location("guide_bank", ROOT / "scripts/generate-guide-bank.py")
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        voices, catalogs = module.catalogs()
        self.assertEqual({"pip", "labrador", "chase", "doraemon", "princess", "kpop"}, set(voices))
        self.assertEqual(6, len(set(voices.values())))
        expected = reading_next_catalog(DATA)
        for guide in voices:
            self.assertEqual(expected, {cue: line for cue, line in catalogs[guide].items() if cue.startswith("reading3:")})
        self.assertEqual(276, sum(sum(cue.startswith("reading3:") for cue in catalog) for catalog in catalogs.values()))
        # Sentence details and the short-u unit add120+276 bindings outside this prefix.
        self.assertEqual(4370, sum(sum(not cue.startswith("reading3:") for cue in catalog) for catalog in catalogs.values()))


if __name__ == "__main__":
    unittest.main()
