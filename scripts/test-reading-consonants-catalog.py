"""Offline fifth-reading semantic guards; no synthesis, app build or network."""
import copy
import importlib.util
import json
from pathlib import Path
import unittest

from reading_consonants_catalog import reading_consonants_catalog


ROOT = Path(__file__).resolve().parent.parent
DATA = json.loads((ROOT / "src/data/readingConsonants.json").read_text(encoding="utf-8"))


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


def record_paths():
    yield ()
    for index in range(3):
        yield ("graphemes", index)
    for unit in ("sounds", "builder", "texts"):
        yield (unit,)
    for unit, count in (("sounds", 3), ("builder", 8)):
        for index in range(count):
            yield (unit, "rounds", index)
    for index in range(2):
        yield ("texts", "passages", index)
        for choice in range(2):
            yield ("texts", "passages", index, "choices", choice)


def reference_paths():
    for index in range(3):
        yield ("graphemes", index, "referenceCue")
    for unit in ("sounds", "builder", "texts"):
        yield (unit, "introCue")
    for unit, count, fields in (
        ("sounds", 3, ("referenceCue", "promptCue", "hintCue", "correctCue")),
        ("builder", 8, ("referenceCue", "hintCue", "correctCue")),
    ):
        for index in range(count):
            for field in fields:
                yield (unit, "rounds", index, field)
    for index in range(2):
        for field in ("referenceCue", "questionCue", "hintCue"):
            yield ("texts", "passages", index, field)
        for choice in range(2):
            yield ("texts", "passages", index, "choices", choice, "feedbackCue")


class ReadingConsonantsCatalog(unittest.TestCase):
    invalid_cases = 0

    def reject(self, data, label):
        with self.subTest(mutation=label), self.assertRaises(ValueError):
            reading_consonants_catalog(data)
        type(self).invalid_cases += 1

    @classmethod
    def tearDownClass(cls):
        print(f"Fifth reading guard rejected {cls.invalid_cases} malformed or semantic cases.")

    def test_complete_catalog_has_independent_targets_relations_and_all_references(self):
        result = reading_consonants_catalog(DATA)
        self.assertEqual(46, len(result))
        self.assertEqual(DATA["lines"], result)
        self.assertEqual(["r", "k", "v"], [item["letter"] for item in DATA["graphemes"]])
        self.assertEqual(
            [("ram", "first", "r"), ("kit", "first", "k"), ("van", "first", "v")],
            [(item["word"], item["position"], item["answer"]) for item in DATA["sounds"]["rounds"]],
        )
        self.assertEqual([1, 2, 0], [item["choices"].index(item["answer"]) for item in DATA["sounds"]["rounds"]])
        self.assertNotIn("c", DATA["sounds"]["rounds"][1]["choices"])
        words = [item["word"] for item in DATA["builder"]["rounds"]]
        self.assertEqual(["ram", "ran", "van", "fan", "fin", "fit", "kit", "kid"], words)
        self.assertEqual(
            [[2], [0], [0], [1], [2], [0], [2]],
            [[index for index, (left, right) in enumerate(zip(previous, current)) if left != right]
             for previous, current in zip(words, words[1:])],
        )
        self.assertEqual("Where did Rob hide the bag?", result["reading5:texts:red-van:question"])
        self.assertEqual("What did Kim hide?", result["reading5:texts:kim-cap:question"])
        self.assertEqual(
            [[("in a van", True), ("on a log", False)], [("a kit", False), ("a cap", True)]],
            [[(choice["text"], choice["correct"]) for choice in passage["choices"]]
             for passage in DATA["texts"]["passages"]],
        )
        self.assertEqual(set(result), {at(DATA, path) for path in reference_paths()})
        result["reading5:word:ram"] = "Only the returned dictionary changes."
        self.assertEqual("Ram.", DATA["lines"]["reading5:word:ram"])

    def test_malformed_types_raise_value_errors_before_hashing_or_iteration(self):
        cases = [
            ((), None), ((), []), ((), True), ((), "not a record"),
            (("lines",), []), (("lines", "reading5:sounds:intro"), {}),
            (("graphemes",), {}), (("graphemes", 0), []),
            (("graphemes", 0, "letter"), []), (("graphemes", 0, "capital"), {}),
            (("graphemes", 0, "referenceCue"), []),
            (("sounds",), []), (("sounds", "coachText"), {}),
            (("sounds", "title"), []), (("sounds", "objective"), False),
            (("sounds", "letters"), {}), (("sounds", "rounds"), {}),
            (("sounds", "rounds", 0), []), (("sounds", "rounds", 0, "id"), {}),
            (("sounds", "rounds", 0, "word"), {}), (("sounds", "rounds", 0, "position"), []),
            (("sounds", "rounds", 0, "choices"), {}),
            (("sounds", "rounds", 0, "choices"), ["m", ["r"], "l"]),
            (("sounds", "rounds", 0, "answer"), []),
            (("sounds", "rounds", 0, "referenceCue"), {}),
            (("sounds", "rounds", 0, "promptCue"), []),
            (("builder",), []), (("builder", "id"), []),
            (("builder", "objective"), {}), (("builder", "rounds"), {}),
            (("builder", "rounds", 0), []), (("builder", "rounds", 0, "word"), []),
            (("builder", "rounds", 0, "tiles"), {}),
            (("builder", "rounds", 0, "tiles"), ["r", "a", "m", ["n"]]),
            (("builder", "rounds", 0, "hintCue"), {}),
            (("texts",), []), (("texts", "introCue"), []), (("texts", "passages"), {}),
            (("texts", "passages", 0), []), (("texts", "passages", 0, "id"), {}),
            (("texts", "passages", 0, "text"), []),
            (("texts", "passages", 0, "questionCue"), {}),
            (("texts", "passages", 0, "choices"), {}),
            (("texts", "passages", 0, "choices", 0), []),
            (("texts", "passages", 0, "choices", 0, "id"), {}),
            (("texts", "passages", 0, "choices", 0, "text"), []),
            (("texts", "passages", 0, "choices", 0, "correct"), 1),
            (("texts", "passages", 1, "choices", 0, "correct"), 0),
            (("texts", "passages", 0, "choices", 0, "correct"), "true"),
            (("texts", "passages", 1, "choices", 0, "correct"), "false"),
            (("texts", "passages", 0, "choices", 0, "feedbackCue"), {}),
        ]
        for path, value in cases:
            self.reject(changed(path, value), (path, value))

    def test_record_shapes_counts_unit_roles_and_blank_fields_are_strict(self):
        # Each independently rendered record needs its fields; an added score or
        # omitted identity must not silently acquire a meaning at synthesis time.
        for path in record_paths():
            extra = copy.deepcopy(DATA)
            at(extra, path)["score"] = 100
            self.reject(extra, (path, "extra-assessment-field"))
            missing = copy.deepcopy(DATA)
            target = at(missing, path)
            del target[next(iter(target))]
            self.reject(missing, (path, "missing-required-field"))
        cases = [
            (("graphemes",), DATA["graphemes"][:2]),
            (("sounds", "rounds"), DATA["sounds"]["rounds"][:2]),
            (("builder", "rounds"), DATA["builder"]["rounds"][:7]),
            (("texts", "passages"), DATA["texts"]["passages"][:1]),
            (("texts", "passages", 0, "choices"), DATA["texts"]["passages"][0]["choices"][:1]),
            (("sounds", "id"), "reading4-sound-links"),
            (("builder", "id"), "reading5-sound-links"),
            (("texts", "id"), "reading5-other-text"),
            (("sounds", "title"), " "), (("builder", "objective"), ""),
            (("texts", "coachText"), "\t"),
            (("lines", "reading5:builder:ram:hint"), " "),
            (("sounds", "title"), " Add r, k and v"),
        ]
        for path, value in cases:
            self.reject(changed(path, value), path)

    def test_sound_targets_inventory_distractors_and_answer_positions_are_independent(self):
        cases = [
            (("graphemes", 0, "letter"), "l"), (("graphemes", 0, "capital"), "L"),
            (("graphemes", 1, "letter"), "c"), (("graphemes", 1, "capital"), "C"),
            (("graphemes", 2, "referenceCue"), "reading5:word:fan"),
            (("sounds", "letters"), ["r", "v", "k"]),
            (("builder", "newLetters"), ["r", "k", "v", "q"]),
            (("sounds", "rounds", 0, "position"), "last"),
            (("sounds", "rounds", 1, "position"), "middle"),
            (("sounds", "rounds", 2, "word"), "fan"),
            (("sounds", "rounds", 0, "id"), "last-in-ram"),
            (("sounds", "rounds", 0, "answer"), "m"),
            (("sounds", "rounds", 1, "answer"), "c"),
            (("sounds", "rounds", 2, "answer"), "f"),
            (("sounds", "rounds", 0, "choices"), ["m", "l", "n"]),
            (("sounds", "rounds", 0, "choices"), ["r", "r", "m"]),
            (("sounds", "rounds", 0, "choices"), ["q", "r", "m"]),
            (("sounds", "rounds", 0, "choices"), ["M", "r", "l"]),
            (("sounds", "rounds", 0, "choices"), ["m", "r", "ll"]),
            (("sounds", "rounds", 0, "choices"), ["m", "r"]),
            (("sounds", "rounds", 0, "choices"), ["m", "r", "l", "s"]),
            # c is taught and matches the heard initial sound, but this task is
            # about k in the named spelling kit. A generic inventory check misses it.
            (("sounds", "rounds", 1, "choices"), ["c", "p", "k"]),
            (("sounds", "rounds", 1, "choices"), ["t", "c", "k"]),
            (("sounds", "rounds", 1, "referenceCue"), "reading5:word:kid"),
        ]
        for path, value in cases:
            self.reject(changed(path, value), (path, value))
        for index, answer_index in enumerate((1, 2, 0)):
            original = DATA["sounds"]["rounds"][index]["choices"]
            for wrong_index in range(3):
                if wrong_index == answer_index:
                    continue
                choices = original.copy()
                choices[answer_index], choices[wrong_index] = choices[wrong_index], choices[answer_index]
                self.reject(changed(("sounds", "rounds", index, "choices"), choices), (index, "changed-answer-position"))

    def test_spelling_rejects_missing_repeated_foreign_tiles_and_unreviewed_chains(self):
        cases = [
            (("builder", "rounds", 0, "tiles"), ["r", "a", "m", "m"]),
            (("builder", "rounds", 0, "tiles"), ["r", "a", "n", "f"]),
            (("builder", "rounds", 0, "tiles"), ["r", "a", "m", "q"]),
            (("builder", "rounds", 0, "tiles"), ["r", "a", "m", "N"]),
            (("builder", "rounds", 0, "tiles"), ["r", "a", "m", "ran"]),
            (("builder", "rounds", 0, "tiles"), ["r", "a", "m"]),
            (("builder", "rounds", 0, "tiles"), ["r", "a", "m", "n", "s"]),
            (("builder", "rounds", 0, "word"), "Ram"),
            (("builder", "rounds", 0, "id"), "build-ran"),
            (("builder", "rounds", 0, "referenceCue"), "reading5:word:ran"),
            (("builder", "rounds", 6, "tiles"), ["c", "i", "t", "f"]),
            (("builder", "rounds", 6, "word"), "cit"),
            (("builder", "rounds", 7, "word"), "cid"),
            (("lines", "reading5:word:ran"), "Run."),
        ]
        for path, value in cases:
            self.reject(changed(path, value), (path, value))
        # Introduced letters and solvable tiles are insufficient: keep the eight
        # original targets and each intended changed position in the word trail.
        for index, alternative in enumerate(("rag", "rat", "vat", "fat", "fib", "sit", "kin", "kin")):
            self.reject(changed(("builder", "rounds", index, "word"), alternative), (index, alternative))
        for index in range(7):
            swapped = copy.deepcopy(DATA)
            swapped["builder"]["rounds"][index:index + 2] = reversed(swapped["builder"]["rounds"][index:index + 2])
            self.reject(swapped, (index, "adjacent-words-reordered"))
        for index, item in enumerate(DATA["builder"]["rounds"]):
            distractor = next(letter for letter in item["tiles"] if letter not in item["word"])
            for removed in item["word"]:
                replacement = [letter if letter != removed else distractor for letter in item["tiles"]]
                self.reject(changed(("builder", "rounds", index, "tiles"), replacement), (item["word"], "missing", removed))

    def test_literal_questions_and_choice_truths_do_not_follow_self_consistent_wrong_data(self):
        cases = [
            (("texts", "passages", 0, "text"), "Kim had a red van. Rob hid a bag on a log. Kim sat."),
            (("texts", "passages", 0, "text"), "Kim had a red bag. Rob hid a van in it. Kim sat."),
            (("texts", "passages", 0, "text"), "Rob had a red van. Kim hid a bag in it. Rob sat."),
            (("texts", "passages", 0, "text"), "Kim had a red van. Rob hid a bag in it. Kim ran."),
            (("texts", "passages", 1, "text"), "Rob hid a cap in a van. Kim hid a kit in a bag. Rob sat."),
            (("texts", "passages", 1, "text"), "Kim hid a kit in a van. Rob hid a cap in a bag. Rob sat."),
            (("texts", "passages", 1, "text"), "Rob hid a kit in a bag. Kim hid a cap in a van. Rob sat."),
            (("texts", "passages", 1, "text"), "Rob hid a kit in a van. Kim hid a cup in a bag. Rob sat."),
            (("texts", "passages", 0, "id"), "kim-cap"),
            (("lines", "reading5:texts:red-van:question"), "Where is the bag now?"),
            (("lines", "reading5:texts:red-van:question"), "What did Rob hide?"),
            (("lines", "reading5:texts:kim-cap:question"), "What did Rob hide?"),
            (("lines", "reading5:texts:kim-cap:question"), "Where did Kim hide the cap?"),
            (("texts", "passages", 0, "choices", 0, "text"), "on a log"),
            (("texts", "passages", 0, "choices", 1, "text"), "in a van"),
            (("texts", "passages", 1, "choices", 0, "text"), "a cap"),
            (("texts", "passages", 1, "choices", 1, "text"), "a kit"),
            (("texts", "passages", 1, "choices", 0, "id"), "cap"),
            (("texts", "passages", 0, "choices", 0, "feedbackCue"), "reading5:texts:red-van:log"),
            (("texts", "passages", 1, "questionCue"), "reading5:texts:red-van:question"),
        ]
        for path, value in cases:
            self.reject(changed(path, value), (path, value))
        for passage_index in range(2):
            for choice_index in range(2):
                path = ("texts", "passages", passage_index, "choices", choice_index, "correct")
                self.reject(changed(path, not at(DATA, path)), (path, "wrong-literal-truth"))
            reversed_keys = copy.deepcopy(DATA)
            for choice in reversed_keys["texts"]["passages"][passage_index]["choices"]:
                choice["correct"] = not choice["correct"]
            self.reject(reversed_keys, (passage_index, "reversed-answer-key"))
            swapped = copy.deepcopy(DATA)
            swapped["texts"]["passages"][passage_index]["choices"].reverse()
            self.reject(swapped, (passage_index, "reordered-choices"))
        for passage_index, replacement in (
            (0, "Kim had a red van. Rob hid a bag on a log. Kim sat."),
            (1, "Rob hid a cap in a van. Kim hid a kit in a bag. Rob sat."),
        ):
            self_consistent = copy.deepcopy(DATA)
            passage = self_consistent["texts"]["passages"][passage_index]
            passage["text"] = replacement
            self_consistent["lines"][passage["referenceCue"]] = replacement
            for choice in passage["choices"]:
                choice["correct"] = not choice["correct"]
            self.reject(self_consistent, (passage_index, "self-consistent-but-wrong-meaning"))

    def test_feedback_keeps_sound_contrasts_spelling_changes_and_vocabulary_meanings(self):
        replacements = [
            ("sounds:ram:prompt", "first sound", "last sound"),
            ("sounds:ram:hint", "without adding a vowel", "by adding a vowel"),
            ("sounds:kit:prompt", "in the spelling kit", "in every spelling"),
            ("sounds:kit:correct", "the same sound", "different sounds"),
            ("sounds:van:hint", "in van uses voice", "in van has no voice"),
            ("sounds:van:correct", "It uses voice", "It never uses voice"),
            ("builder:ram:correct", "an adult male sheep", "an adult female sheep"),
            ("builder:ran:correct", "past of run", "present of run"),
            ("builder:van:correct", "road vehicle", "small boat"),
            ("builder:fan:correct", "moves air", "stops every breeze"),
            ("builder:fin:correct", "fish part", "bird wing"),
            ("builder:fit:correct", "right size", "wrong size"),
            ("builder:kit:correct", "a group of things for an activity", "one kind of animal"),
            ("builder:kid:correct", "a child", "an adult"),
            ("builder:ran:hint", "first two letters", "last two letters"),
            ("builder:fin:hint", "middle letter", "first letter"),
            ("builder:kit:hint", "using the spelling kit", "using the spelling cit"),
            ("builder:kid:correct", "last letter changed", "first letter changed"),
            ("texts:red-van:hint", "it means the van", "it means the bag"),
            ("texts:red-van:van", "it means the van", "it means the bag"),
            ("texts:red-van:log", "do not say on a log", "say on a log"),
            ("texts:kim-cap:hint", "Find Kim", "Find Rob"),
            ("texts:kim-cap:kit", "question asks about Kim", "question asks about Rob"),
            ("texts:kim-cap:cap", "Kim hid a cap", "Kim hid a kit"),
        ]
        for suffix, before, after in replacements:
            key = "reading5:" + suffix
            self.assertIn(before, DATA["lines"][key])
            self.reject(changed(("lines", key), DATA["lines"][key].replace(before, after)), (key, before))
        # Retaining every reviewed anchor is not enough: all sound/meaning
        # feedback must also reject a contradictory claim appended to the end.
        contradictions = {
            "sounds:kit:correct": " Any first letter is equally correct in the spelling kit.",
            "sounds:van:hint": " Van and fan start with the same unvoiced sound.",
            "builder:ran:correct": " Ran means running that will happen tomorrow.",
            "builder:kit:correct": " Children must use actual tools for this activity.",
            "texts:red-van:van": " It refers to the bag, so the bag was hidden inside itself.",
            "texts:kim-cap:cap": " The answer about Kim is actually the kit hidden by Rob.",
        }
        for suffix, contradiction in contradictions.items():
            key = "reading5:" + suffix
            self.reject(changed(("lines", key), DATA["lines"][key] + contradiction), (key, "appended-contradiction"))

    def test_adult_support_retains_precise_models_function_words_and_honest_limits(self):
        replacements = [
            ("sounds", "r represents /r/", "r represents /l/"),
            ("sounds", "k represents /k/", "k represents /s/"),
            ("sounds", "v represents /v/", "v represents /f/"),
            ("sounds", "without prescribing one tongue position for r", "by prescribing one tongue position for r"),
            ("sounds", "without an added vowel", "with an added vowel"),
            ("sounds", "does not uniquely choose a spelling", "uniquely chooses a spelling"),
            ("sounds", "c is deliberately excluded", "c must be included"),
            ("sounds", "while using voice", "without using voice"),
            ("sounds", "Do not add uh or say a letter name", "Add uh or say a letter name"),
            ("sounds", "not isolated phonemes", "isolated phonemes"),
            ("sounds", "without asking a child to change their home accent", "asking a child to change their home accent"),
            ("builder", "use k in kit and kid", "use c in kit and kid"),
            ("builder", "Do not infer a unique sound-to-spelling rule", "Infer a unique sound-to-spelling rule"),
            ("builder", "voiced v in van", "unvoiced v in van"),
            ("builder", "ran is the past of run", "ran is the present of run"),
            ("builder", "kid means a child rather than a young goat", "kid means only a young goat"),
            ("builder", "no actual tools are needed", "actual tools are required"),
            ("builder", "not evidence of unseen decoding", "evidence of unseen decoding"),
            ("builder", "do not measure pronunciation or fluency", "measure pronunciation and fluency"),
            ("texts", "capital K and R to lowercase k and r", "capital K and R to lowercase c and l"),
            ("texts", "had as possessed earlier", "had as possesses now"),
            ("texts", "hid as the past of hide and sat as the past of sit", "hid as the present of hide and sat as the present of sit"),
            ("texts", "it refers to the van", "it refers to the bag"),
            ("texts", "not its own hiding place", "also its own hiding place"),
            ("texts", "track Rob and Kim separately", "treat Rob and Kim as the same person"),
            ("texts", "In and it are two-sound VC words", "In and it are three-sound CVC words"),
            ("texts", "article a is separately modeled", "article a is never modeled"),
            ("texts", "not the short-a sound from hat or the letter name", "always the short-a sound from hat or the letter name"),
            ("texts", "It is not a CVC decoding target", "It is a CVC decoding target"),
            ("texts", "Connected had can reduce", "Connected had never reduces"),
            ("texts", "can sound different in natural American speech", "always sound identical in natural American speech"),
            ("texts", "without revealing either answer", "revealing both answers"),
            ("texts", "A correct choice does not show independent reading", "A correct choice shows independent reading"),
            ("texts", "listening to a reference does not measure decoding, speech or fluency", "listening to a reference measures decoding, speech and fluency"),
            ("texts", "do not infer where either hidden object still is", "infer where both hidden objects still are"),
        ]
        for unit, before, after in replacements:
            self.assertIn(before, DATA[unit]["coachText"])
            self.reject(changed((unit, "coachText"), DATA[unit]["coachText"].replace(before, after)), (unit, before))
        for unit in ("sounds", "builder", "texts"):
            self.reject(changed((unit, "coachText"), "Ask a grown-up for help and try again."), (unit, "removed-teaching"))
            self.reject(changed((unit, "coachText"), DATA[unit]["coachText"] + " A correct answer proves independent reading."),
                        (unit, "appended-contradictory-limit"))

    def test_every_reference_rejects_missing_foreign_and_cross_role_audio(self):
        for path in reference_paths():
            original = at(DATA, path)
            self.reject(changed(path, original.replace("reading5:", "reading4:", 1)), (path, "foreign-unit"))
        for key in DATA["lines"]:
            missing = copy.deepcopy(DATA)
            del missing["lines"][key]
            self.reject(missing, (key, "missing-line"))
        cases = [
            (("builder", "rounds", 0, "hintCue"), "reading5:builder:ram:correct"),
            (("sounds", "rounds", 0, "correctCue"), "reading5:sounds:van:correct"),
            (("texts", "passages", 0, "referenceCue"), "reading5:texts:kim-cap:reference"),
            (("texts", "passages", 1, "choices", 1, "feedbackCue"), "reading5:texts:kim-cap:kit"),
        ]
        for path, value in cases:
            self.reject(changed(path, value), path)
        for key in ("reading4:word:ram", "reading5:unused:reference", "reading5:word:RAM", 123):
            foreign = copy.deepcopy(DATA)
            foreign["lines"][key] = foreign["lines"].pop("reading5:word:ram")
            self.reject(foreign, (key, "replacement-key"))
        orphan = copy.deepcopy(DATA)
        orphan["lines"]["reading5:unused:reference"] = "An unused ordinary line."
        self.reject(orphan, "extra-orphan")

    def test_narration_is_ordinary_text_with_no_speech_or_independent_decoding_claim(self):
        for value in ("r", "/r/", "[r]", "ɹ", "æ", "<phoneme>r</phoneme>", "R.", "Ram", " Ram."):
            path = ("lines", "reading5:word:ram") if "Ram" in value else ("lines", "reading5:sounds:ram:hint")
            self.reject(changed(path, value), value)
        claims = ("I heard you read perfectly.", "Your reading score is one hundred.",
                  "You read it independently.", "Your answer proves you can read.")
        for claim in claims:
            for path in (("lines", "reading5:builder:ram:correct"), ("sounds", "title"), ("texts", "objective")):
                self.reject(changed(path, at(DATA, path) + " " + claim), (path, claim))

    def test_incidental_titles_valid_distractors_and_tile_orders_are_not_cloned(self):
        # Exact contracts protect teaching meaning rather than irrelevant JSON
        # formatting, dictionary order, shuffled tiles or incidental headings.
        data = copy.deepcopy(DATA)
        data["sounds"]["title"] = "Three more letter links"
        data["builder"]["objective"] = "Spell the heard words with your grown-up."
        data["sounds"]["rounds"][0]["choices"] = ["n", "r", "b"]
        for item in data["builder"]["rounds"]:
            item["tiles"].reverse()
        data["lines"] = dict(reversed(list(data["lines"].items())))
        self.assertEqual(DATA["lines"], reading_consonants_catalog(data))

    def test_actual_generator_routes_276_new_and_preserves_4766_prior_bindings(self):
        spec = importlib.util.spec_from_file_location("guide_bank", ROOT / "scripts/generate-guide-bank.py")
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        voices, catalogs = module.catalogs()
        self.assertEqual({"pip", "labrador", "chase", "doraemon", "princess", "kpop"}, set(voices))
        self.assertEqual(6, len(set(voices.values())))
        expected = reading_consonants_catalog(DATA)
        for guide in voices:
            self.assertEqual(expected, {cue: line for cue, line in catalogs[guide].items() if cue.startswith("reading5:")})
        self.assertEqual(276, sum(sum(cue.startswith("reading5:") for cue in catalog) for catalog in catalogs.values()))
        self.assertEqual(4994, sum(sum(not cue.startswith("reading5:") for cue in catalog) for catalog in catalogs.values()))
        self.assertEqual(5270, sum(len(catalog) for catalog in catalogs.values()))


if __name__ == "__main__":
    unittest.main()
