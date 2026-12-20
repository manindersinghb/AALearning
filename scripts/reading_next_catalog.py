"""Guard the reviewed third cumulative reading unit before text synthesis.

The semantic contracts below are independent of the source JSON and tile solver.
Changing these targets, sound positions or literal meanings needs content review.
Adult sound explanations are visible coaching, never standalone narrated phonemes.
"""
import re


BASELINE_LETTERS = frozenset("mastpinocdg")
NEW_LETTERS = ["e", "b", "h"]
INVENTORY = BASELINE_LETTERS | frozenset(NEW_LETTERS)
SOUNDS = (("pen", "middle", "e"), ("bin", "first", "b"), ("hat", "first", "h"))
WORDS = ("hen", "pen", "pin", "bin", "bit", "bat", "hat", "had")
CHANGED_POSITIONS = (0, 1, 0, 2, 1, 0, 2)
PASSAGES = (
    (
        "ben-pen", "Ben had a pen. Pam had a hat. Ben sat.", "Who had a hat?",
        (("pam", "Pam", True), ("ben", "Ben", False)),
    ),
    (
        "pam-hid", "Pam hid a hat. Ben hid a pen. Pam sat.", "What did Ben hide?",
        (("hat", "a hat", False), ("pen", "a pen", True)),
    ),
)
TEXT_WORDS = frozenset({"Ben", "Pam", "had", "a", "pen", "hat", "sat", "hid"})


def reading_next_catalog(data) -> dict:
    def require(condition, message):
        if not condition:
            raise ValueError(message)

    def shape(item, fields):
        require(isinstance(item, dict) and set(item) == fields,
                "Third reading record fields differ from the reviewed contract.")

    def text(value):
        require(isinstance(value, str) and bool(value.strip()),
                "Third reading text must be nonempty text.")

    def no_assessment_claim(value):
        require(not re.search(
            r"\b(?:I|we) (?:heard you|can hear you|listened to your answer)\b"
            r"|\byour (?:pronunciation|fluency|reading) (?:score|accuracy)\b"
            r"|\byou (?:spoke|read) (?:it )?(?:fluently|independently|perfectly)\b"
            r"|\b(?:this|your answer|a correct choice) (?:proves|shows) (?:that )?you (?:can read|decoded|read independently)\b",
            value, re.I), "Third reading choices must not infer speech or independent reading.")

    def ordinary(value):
        text(value)
        require(not re.search(r"[/<>\[\]]|[\u0250-\u02ffæ]", value),
                "Third reading narration needs ordinary text, not phonemes or markup.")
        no_assessment_claim(value)

    def grounded(value, anchors):
        # Require the reviewed explanation, not mere occurrence of target words.
        # Additional supportive wording may change without changing the meaning.
        require(all(anchor.casefold() in value.casefold() for anchor in anchors),
                "Third reading support lost its reviewed sound, spelling or sentence grounding.")

    shape(data, {"graphemes", "lines", "sounds", "builder", "texts"})
    lines = data["lines"]
    expected_keys = {f"reading3:word:{word}" for word in WORDS}
    expected_keys.update(f"reading3:{kind}:intro" for kind in ("sounds", "builder", "texts"))
    expected_keys.update(f"reading3:sounds:{word}:{role}" for word, _, _ in SOUNDS
                         for role in ("prompt", "hint", "correct"))
    expected_keys.update(f"reading3:builder:{word}:{role}" for word in WORDS
                         for role in ("hint", "correct"))
    for identity, _, _, choices in PASSAGES:
        expected_keys.update(f"reading3:texts:{identity}:{role}" for role in
                             ("reference", "question", "hint", *(choice[0] for choice in choices)))
    require(isinstance(lines, dict) and len(lines) == 46,
            "Expected forty-six third reading narration cues.")
    for key, value in lines.items():
        require(isinstance(key, str) and bool(re.fullmatch(r"reading3:[a-z0-9-]+(?::[a-z0-9-]+)+", key)),
                "Third reading cue must use its own namespace.")
        ordinary(value)
        if not key.startswith("reading3:word:"):
            require(len(re.findall(r"[A-Za-z]+", value)) >= 3,
                    "Third reading narration must not be an isolated sound or letter.")
    require(set(lines) == expected_keys, "Third reading cue roles differ from the reviewed catalog.")
    used = set()

    def cue(actual, expected):
        require(isinstance(actual, str) and actual == expected and actual in lines,
                "Third reading cue is missing or linked to another task or role.")
        used.add(actual)
        return lines[actual]

    def word_reference(actual, word):
        require(cue(actual, f"reading3:word:{word}") == word.capitalize() + ".",
                "Third reading whole-word reference differs from its target.")

    def single_letters(items, count):
        require(isinstance(items, list) and len(items) == count
                and all(isinstance(item, str) and bool(re.fullmatch(r"[a-z]", item)) for item in items),
                "Third reading choices need distinct lowercase single-letter strings.")
        require(len(set(items)) == count and set(items) <= INVENTORY,
                "Third reading choices repeat a letter or use an untaught letter.")

    graphemes = data["graphemes"]
    require(isinstance(graphemes, list) and len(graphemes) == 3,
            "Exactly three new letter links are required.")
    require(len(BASELINE_LETTERS) == 11 and len(INVENTORY) == 14,
            "Third reading inventory must add exactly e, b and h to the eleven reviewed letters.")
    for item, (word, _, letter) in zip(graphemes, SOUNDS, strict=True):
        shape(item, {"letter", "capital", "referenceCue"})
        require(item["letter"] == letter and item["capital"] == letter.upper(),
                "Third reading lowercase and capital links differ.")
        word_reference(item["referenceCue"], word)

    base = {"id", "title", "objective", "introCue", "coachText"}
    sounds, builder, texts = (data[key] for key in ("sounds", "builder", "texts"))
    for unit, extra, kind, identity in (
        (sounds, {"letters", "rounds"}, "sounds", "reading3-sound-links"),
        (builder, {"newLetters", "rounds"}, "builder", "reading3-blend-and-build"),
        (texts, {"passages"}, "texts", "reading3-short-text"),
    ):
        shape(unit, base | extra)
        require(unit["id"] == identity, "Third reading unit identity differs.")
        for field in ("title", "objective", "coachText"):
            text(unit[field])
            no_assessment_claim(unit[field])
        cue(unit["introCue"], f"reading3:{kind}:intro")
    require(sounds["letters"] == NEW_LETTERS and builder["newLetters"] == NEW_LETTERS,
            "Third reading must introduce only e, b and h in the reviewed order.")
    inventory_anchor = "m, a, s, t, p, i, n, o, c, d, g, e, b and h"
    grounded(sounds["coachText"], (
        inventory_anchor,
        "e/E using the middle sound of pen", "b/B using the first sound of bin",
        "h/H using the first sound of hat", "e represents /ɛ/", "b represents /b/", "h represents /h/",
        "keep b quick without an added uh or a letter name", "make h a gentle breath",
        "The clips say whole words, not isolated phonemes", "Respect home accents, including a pen/pin merger",
        "do not ask a child to change their home accent", "does not assess speech or accent",
    ))
    grounded(builder["coachText"], (
        inventory_anchor, "hen, pen, pin, bin, bit, bat, hat, had; each step changes one letter",
        "had means possessed earlier", "clear whole-word had with short a", "connected had can reduce",
        "Adult models b without an added uh and h as a gentle breath", "Respect home accents, including a pen/pin merger",
        "spelling/encoding practice, not evidence that the child decoded an unseen word",
        "Correct tiles do not measure pronunciation or fluency",
    ))
    grounded(texts["coachText"], (
        inventory_anchor, "names Ben and Pam", "capital B and P to lowercase b and p",
        "names start with capitals", "clear whole word had with short a; here it means possessed earlier",
        "hid as the past of hide and sat as the past of sit",
        "article a is separately modeled in the whole phrase a hat",
        "it helps name one thing and often has a reduced vowel in connected speech, not the short-a sound from hat or the letter name",
        "Connected had can reduce too", "distinguish it from the clear whole-word Had reference",
        "unrelated examples", "without revealing either answer", "a is an explicitly taught function word, not a CVC decoding target",
        "adult help, hints and references remain available", "not proof of unseen reading or measured performance",
        "A correct choice does not show independent reading",
        "listening to a reference does not measure decoding, speech or fluency",
        "Respect home accents, including a pen/pin merger",
        "do not infer who still has an object or where it was hidden",
    ))
    grounded(lines["reading3:sounds:intro"], ("These clips say whole words", "grown-up can model the first or middle sound"))
    grounded(lines["reading3:builder:intro"], ("Hear each whole word", "Each next word changes one letter", "spelling practice"))
    grounded(lines["reading3:texts:intro"], ("model a hat as a whole phrase", "explain had, hid and sat", "whole-text model"))

    sound_rounds = sounds["rounds"]
    require(isinstance(sound_rounds, list) and len(sound_rounds) == 3,
            "Three reviewed third reading sound choices are required.")
    answer_positions = set()
    for item, (word, position, answer) in zip(sound_rounds, SOUNDS, strict=True):
        shape(item, {"id", "word", "referenceCue", "position", "choices", "answer", "promptCue", "hintCue", "correctCue"})
        require((item["word"], item["position"], item["answer"]) == (word, position, answer)
                and item["id"] == f"{position}-in-{word}",
                "Third reading sound target, letter or position differs.")
        single_letters(item["choices"], 3)
        require(answer in item["choices"], "Third reading sound choice omits its answer.")
        answer_positions.add(item["choices"].index(answer))
        word_reference(item["referenceCue"], word)
        for field, role in (("promptCue", "prompt"), ("hintCue", "hint"), ("correctCue", "correct")):
            cue(item[field], f"reading3:sounds:{word}:{role}")
        grounded(lines[item["promptCue"]], (
            f"Hear the whole word {word}", f"Which letter shows its {position} sound?",
            "Ask a grown-up to model that sound",
        ))
        grounded(lines[item["correctCue"]], (
            f"This letter shows the {position} sound in {word}", "blend the whole word with your grown-up",
        ))
        hint_anchors = {
            "pen": ("between the first and last letters of pen", "grown-up can model the middle sound without saying a letter name"),
            "bin": ("at the start of bin", "quick sound made as the lips open, without adding a vowel"),
            "hat": ("at the start of hat", "gentle breath before the middle sound, without adding a vowel"),
        }
        grounded(lines[item["hintCue"]], hint_anchors[word])
    require(len(answer_positions) > 1, "Third reading sound answer positions must vary.")

    rounds = builder["rounds"]
    require(isinstance(rounds, list) and len(rounds) == 8,
            "Eight reviewed third reading spelling targets are required.")
    actual_words = []
    for item, word in zip(rounds, WORDS, strict=True):
        shape(item, {"id", "word", "referenceCue", "tiles", "hintCue", "correctCue"})
        require(item["id"] == f"build-{word}" and item["word"] == word,
                "Third reading spelling target or chain order differs.")
        single_letters(item["tiles"], 4)
        require(set(word) < set(item["tiles"]) and len(set(item["tiles"]) - set(word)) == 1,
                "Third reading spelling must contain its three target letters and one distractor.")
        actual_words.append(item["word"])
        word_reference(item["referenceCue"], word)
        cue(item["hintCue"], f"reading3:builder:{word}:hint")
        cue(item["correctCue"], f"reading3:builder:{word}:correct")
        grounded(lines[item["correctCue"]], (f"You built {word}.",))
        if word == "hen":
            grounded(lines[item["hintCue"]], ("Hen has three sounds", "breath from hat", "middle sound from pen", "sound at the end"))
            grounded(lines[item["correctCue"]], ("A hen is an adult female chicken",))
        else:
            index = WORDS.index(word)
            previous, changed = WORDS[index - 1], CHANGED_POSITIONS[index - 1]
            position = ("first", "middle", "last")[changed]
            kept = ("last two", "first and last", "first two")[changed]
            grounded(lines[item["hintCue"]], (
                f"Compare {word} with {previous}.", f"Keep the {kept} letters.", f"Change the {position} letter",
            ))
            grounded(lines[item["correctCue"]], (f"The {position} letter changed from {previous}.",))
    grounded(lines["reading3:builder:had:correct"], ("had means someone possessed something earlier", "clear whole word"))
    for previous, current, changed in zip(actual_words[:-1], actual_words[1:], CHANGED_POSITIONS, strict=True):
        positions = [index for index, (a, b) in enumerate(zip(previous, current, strict=True)) if a != b]
        require(positions == [changed], "Third reading chain changed the wrong or multiple letter positions.")

    passages = texts["passages"]
    require(isinstance(passages, list) and len(passages) == 2,
            "Two reviewed third reading connected texts are required.")
    for item, (identity, printed, question, choices) in zip(passages, PASSAGES, strict=True):
        shape(item, {"id", "text", "referenceCue", "questionCue", "hintCue", "choices"})
        require(item["id"] == identity and item["text"] == printed,
                "Third reading controlled possession or hiding text differs.")
        require(set(re.findall(r"[A-Za-z]+", item["text"])) <= TEXT_WORDS
                and set(re.sub(r"[^a-z]", "", item["text"].lower())) <= INVENTORY,
                "Third reading text introduces an unreviewed token or spelling.")
        prefix = f"reading3:texts:{identity}"
        require(cue(item["referenceCue"], prefix + ":reference") == printed,
                "Third reading passage reference differs from the print.")
        require(cue(item["questionCue"], prefix + ":question") == question,
                "Third reading question differs from the reviewed subject or object relation.")
        cue(item["hintCue"], prefix + ":hint")
        actual_choices = item["choices"]
        require(isinstance(actual_choices, list) and len(actual_choices) == 2,
                "Two reviewed third reading meaning choices are required.")
        for choice, (choice_id, choice_text, correct) in zip(actual_choices, choices, strict=True):
            shape(choice, {"id", "text", "correct", "feedbackCue"})
            require(type(choice["correct"]) is bool,
                    "Third reading answer correctness must be a boolean.")
            require((choice["id"], choice["text"], choice["correct"]) == (choice_id, choice_text, correct),
                    "Third reading answer or choice position differs from the stated text.")
            cue(choice["feedbackCue"], prefix + ":" + choice_id)
    # Literal subject/object relations are pinned separately from choice flags.
    # Swapping otherwise valid feedback between the two texts must also fail.
    text_grounding = {
        "ben-pen:hint": ("Find hat in the second sentence", "name before had"),
        "ben-pen:pam": ("Pam had a hat.", "Her name begins the sentence with hat"),
        "ben-pen:ben": ("Ben had a pen in these lines.", "sentence with hat", "name connected to that object"),
        "pam-hid:hint": ("Find Ben at the start of the second sentence", "object after hid"),
        "pam-hid:hat": ("Pam hid a hat in these lines.", "sentence beginning with Ben", "object he hid"),
        "pam-hid:pen": ("Ben hid a pen.", "a pen come after hid in his sentence"),
    }
    for suffix, anchors in text_grounding.items():
        grounded(lines["reading3:texts:" + suffix], anchors)
    require(used == set(lines), "Third reading has an unreferenced or missing narration cue.")
    return lines.copy()
