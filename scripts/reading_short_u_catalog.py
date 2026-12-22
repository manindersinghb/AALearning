"""Validate the fourth cumulative reading unit before ordinary-text synthesis.

Targets and literal relations are independently reviewed constants, rather than
derived from answer flags or a tile solver. Adult phoneme coaching stays visible;
the audio catalog contains whole words and ordinary connected text only.
"""
import re


BASELINE_LETTERS = frozenset("mastpinocdgebh")
NEW_LETTERS = ["u", "f", "l"]
INVENTORY = BASELINE_LETTERS | frozenset(NEW_LETTERS)
SOUNDS = (("sun", "middle", "u"), ("fun", "first", "f"), ("log", "first", "l"))
WORDS = ("sun", "fun", "fan", "fin", "fit", "lit", "lot", "log")
CHANGED_POSITIONS = (0, 1, 1, 2, 0, 1, 2)
PASSAGES = (
    (
        "gus-fan", "Gus had a fan. Gus set it on a mat. Pam sat.", "Where did Gus set the fan?",
        (("log", "on a log", False), ("mat", "on a mat", True)),
    ),
    (
        "gus-lid", "Pam sat on a log. Gus hid a lid. Pam got up.", "What did Gus hide?",
        (("lid", "a lid", True), ("fan", "a fan", False)),
    ),
)
TEXT_WORDS = frozenset({"Gus", "Pam", "had", "a", "fan", "set", "it", "on", "mat", "sat", "log", "hid", "lid", "got", "up"})


def reading_short_u_catalog(data) -> dict:
    def require(condition, message):
        if not condition:
            raise ValueError(message)

    def shape(item, fields):
        require(isinstance(item, dict) and set(item) == fields,
                "Fourth reading record fields differ from the reviewed contract.")

    def text(value):
        require(isinstance(value, str) and bool(value.strip()),
                "Fourth reading text must be nonempty text.")

    def no_assessment_claim(value):
        require(not re.search(
            r"\b(?:I|we) (?:heard you|can hear you|listened to your answer)\b"
            r"|\byour (?:pronunciation|fluency|reading) (?:score|accuracy)\b"
            r"|\byou (?:spoke|read) (?:it )?(?:fluently|independently|perfectly)\b"
            r"|\b(?:this|your answer|a correct choice) (?:proves|shows) (?:that )?you (?:can read|decoded|read independently)\b",
            value, re.I), "Fourth reading choices must not infer speech or independent reading.")

    def ordinary(value):
        text(value)
        require(not re.search(r"[/<>\[\]]|[\u0250-\u02ffæ]", value),
                "Fourth reading narration needs ordinary text, not phonemes or markup.")
        no_assessment_claim(value)

    def grounded(value, anchors):
        require(all(anchor.casefold() in value.casefold() for anchor in anchors),
                "Fourth reading support lost its reviewed sound, spelling or sentence grounding.")

    shape(data, {"graphemes", "lines", "sounds", "builder", "texts"})
    lines = data["lines"]
    expected_keys = {f"reading4:word:{word}" for word in WORDS}
    expected_keys.update(f"reading4:{kind}:intro" for kind in ("sounds", "builder", "texts"))
    expected_keys.update(f"reading4:sounds:{word}:{role}" for word, _, _ in SOUNDS
                         for role in ("prompt", "hint", "correct"))
    expected_keys.update(f"reading4:builder:{word}:{role}" for word in WORDS
                         for role in ("hint", "correct"))
    for identity, _, _, choices in PASSAGES:
        expected_keys.update(f"reading4:texts:{identity}:{role}" for role in
                             ("reference", "question", "hint", *(choice[0] for choice in choices)))
    require(isinstance(lines, dict) and len(lines) == 46,
            "Expected forty-six fourth reading narration cues.")
    for key, value in lines.items():
        require(isinstance(key, str) and bool(re.fullmatch(r"reading4:[a-z0-9-]+(?::[a-z0-9-]+)+", key)),
                "Fourth reading cue must use its own namespace.")
        ordinary(value)
        if not key.startswith("reading4:word:"):
            require(len(re.findall(r"[A-Za-z]+", value)) >= 3,
                    "Fourth reading narration must not be an isolated sound or letter.")
    require(set(lines) == expected_keys, "Fourth reading cue roles differ from the reviewed catalog.")
    used = set()

    def cue(actual, expected):
        require(isinstance(actual, str) and actual == expected and actual in lines,
                "Fourth reading cue is missing or linked to another task or role.")
        used.add(actual)
        return lines[actual]

    def word_reference(actual, word):
        require(cue(actual, f"reading4:word:{word}") == word.capitalize() + ".",
                "Fourth reading whole-word reference differs from its target.")

    def single_letters(items, count):
        require(isinstance(items, list) and len(items) == count
                and all(isinstance(item, str) and bool(re.fullmatch(r"[a-z]", item)) for item in items),
                "Fourth reading choices need distinct lowercase single-letter strings.")
        require(len(set(items)) == count and set(items) <= INVENTORY,
                "Fourth reading choices repeat a letter or use an untaught letter.")

    graphemes = data["graphemes"]
    require(isinstance(graphemes, list) and len(graphemes) == 3,
            "Exactly three new letter links are required.")
    require(len(BASELINE_LETTERS) == 14 and len(INVENTORY) == 17,
            "Fourth reading inventory must add exactly u, f and l to fourteen reviewed letters.")
    for item, (word, _, letter) in zip(graphemes, SOUNDS, strict=True):
        shape(item, {"letter", "capital", "referenceCue"})
        require(item["letter"] == letter and item["capital"] == letter.upper(),
                "Fourth reading lowercase and capital links differ.")
        word_reference(item["referenceCue"], word)

    base = {"id", "title", "objective", "introCue", "coachText"}
    sounds, builder, texts = (data[key] for key in ("sounds", "builder", "texts"))
    for unit, extra, kind, identity in (
        (sounds, {"letters", "rounds"}, "sounds", "reading4-sound-links"),
        (builder, {"newLetters", "rounds"}, "builder", "reading4-blend-and-build"),
        (texts, {"passages"}, "texts", "reading4-short-text"),
    ):
        shape(unit, base | extra)
        require(unit["id"] == identity, "Fourth reading unit identity differs.")
        for field in ("title", "objective", "coachText"):
            text(unit[field])
            no_assessment_claim(unit[field])
        cue(unit["introCue"], f"reading4:{kind}:intro")
    require(sounds["letters"] == NEW_LETTERS and builder["newLetters"] == NEW_LETTERS,
            "Fourth reading must introduce only u, f and l in the reviewed order.")

    inventory_anchor = "m, a, s, t, p, i, n, o, c, d, g, e, b, h, u, f and l"
    grounded(sounds["coachText"], (
        inventory_anchor, "u/U using the middle sound of sun", "f/F using the first sound of fun",
        "l/L using the first sound of log", "u represents /ʌ/", "f represents /f/", "l represents /l/",
        "Model f with a gentle flow of air between the upper teeth and lower lip",
        "model initial l with the tongue just behind the upper front teeth",
        "Do not add uh or say a letter name", "These clips say whole words, not isolated phonemes",
        "initial l example is not a model of final l, which can sound different",
        "Respect home accents; log's vowel varies among American speakers",
        "without asking a child to change their home accent", "does not assess speech or accent",
    ))
    grounded(builder["coachText"], (
        inventory_anchor, "short u in sun, flowing f in fun and initial l in log without an added uh or a letter name",
        "sun, fun, fan, fin, fit, lit, lot, log; each step changes one letter",
        "lit means made bright", "use an electric lamp or a picture, not a flame activity",
        "a lot means a large amount", "Meanings and example phrases use richer adult-supported language beyond the target spellings",
        "Respect home accents; log's vowel varies among American speakers",
        "Whole-word clips do not isolate sounds", "initial l can differ from final l in later words",
        "spelling/encoding practice, not evidence of unseen decoding",
        "Correct tiles do not measure pronunciation or fluency",
    ))
    grounded(texts["coachText"], (
        inventory_anchor, "names Gus and Pam", "capital G and P to lowercase g and p",
        "names start with capitals", "Blend Gus with short u", "had as possessed earlier",
        "hid as the past of hide and sat as the past of sit", "set means placed; in the first scene it refers to the fan",
        "a mat as a small floor covering", "a log as a thick piece of wood from a tree", "a lid as a container cover",
        "Got up here means stood after sitting", "rather than treating the phrase as a new CVC word",
        "On, it and up are two-sound VC words with introduced links",
        "article a is separately modeled in a whole phrase such as a cup",
        "it helps name one thing and often has a reduced vowel in connected speech, not the short-a sound from hat or the letter name",
        "It is not a CVC decoding target", "Connected had can reduce",
        "set it and got up can link across word boundaries and the written t can sound different in natural American speech",
        "separate printed words", "unrelated people and objects without revealing either answer or connecting the fan to its place",
        "adult help, hints and references remain available", "not proof of unseen reading or measured performance",
        "A correct choice does not show independent reading",
        "listening to a reference does not measure decoding, speech or fluency",
        "Respect home accents, including variation in log's vowel",
        "do not infer where the fan still is or where the lid was hidden",
    ))
    grounded(lines["reading4:sounds:intro"], ("Hear the whole words", "grown-up to model the first or middle sound"))
    grounded(lines["reading4:builder:intro"], ("Hear each whole word", "blend with your grown-up", "Each next word changes one letter"))
    grounded(lines["reading4:texts:intro"], ("other people and objects to explain set it and got up", "Read the print", "whole-text model"))

    sound_rounds = sounds["rounds"]
    require(isinstance(sound_rounds, list) and len(sound_rounds) == 3,
            "Three reviewed fourth reading sound choices are required.")
    answer_positions = set()
    for item, (word, position, answer) in zip(sound_rounds, SOUNDS, strict=True):
        shape(item, {"id", "word", "referenceCue", "position", "choices", "answer", "promptCue", "hintCue", "correctCue"})
        require((item["word"], item["position"], item["answer"]) == (word, position, answer)
                and item["id"] == f"{position}-in-{word}",
                "Fourth reading sound target, letter or position differs.")
        single_letters(item["choices"], 3)
        require(answer in item["choices"], "Fourth reading sound choice omits its answer.")
        answer_positions.add(item["choices"].index(answer))
        word_reference(item["referenceCue"], word)
        for field, role in (("promptCue", "prompt"), ("hintCue", "hint"), ("correctCue", "correct")):
            cue(item[field], f"reading4:sounds:{word}:{role}")
        grounded(lines[item["promptCue"]], (
            f"Hear the whole word {word}", f"Which letter shows its {position} sound?",
            "Your grown-up can model that sound",
        ))
        grounded(lines[item["correctCue"]], (f"This letter shows the {position} sound in {word}", "blend the"))
        hint_anchors = {
            "sun": ("between the first and last sounds in sun", "middle sound without a letter name"),
            "fun": ("at the start of fun", "soft stream of air with the upper teeth near the lower lip"),
            "log": ("at the start of log", "tongue touching just behind the upper front teeth"),
        }
        grounded(lines[item["hintCue"]], hint_anchors[word])
    grounded(lines["reading4:sounds:fun:correct"], ("air flowing without adding a vowel",))
    require(len(answer_positions) > 1, "Fourth reading sound answer positions must vary.")

    rounds = builder["rounds"]
    require(isinstance(rounds, list) and len(rounds) == 8,
            "Eight reviewed fourth reading spelling targets are required.")
    actual_words = []
    for item, word in zip(rounds, WORDS, strict=True):
        shape(item, {"id", "word", "referenceCue", "tiles", "hintCue", "correctCue"})
        require(item["id"] == f"build-{word}" and item["word"] == word,
                "Fourth reading spelling target or chain order differs.")
        single_letters(item["tiles"], 4)
        require(set(word) < set(item["tiles"]) and len(set(item["tiles"]) - set(word)) == 1,
                "Fourth reading spelling must contain its three target letters and one distractor.")
        actual_words.append(item["word"])
        word_reference(item["referenceCue"], word)
        cue(item["hintCue"], f"reading4:builder:{word}:hint")
        cue(item["correctCue"], f"reading4:builder:{word}:correct")
        grounded(lines[item["correctCue"]], (f"You built {word}.",))
        if word == WORDS[0]:
            grounded(lines[item["hintCue"]], ("Sun has three sounds", "first sound", "middle sound from sun", "sound at the end", "left to right"))
        else:
            index = WORDS.index(word)
            previous, changed = WORDS[index - 1], CHANGED_POSITIONS[index - 1]
            position = ("first", "middle", "last")[changed]
            kept = ("last two", "first and last", "first two")[changed]
            grounded(lines[item["hintCue"]], (
                f"Compare {word} with {previous}.", f"Keep the {kept} letters.", f"Change the {position} letter",
            ))
            grounded(lines[item["correctCue"]], (f"The {position} letter changed from {previous}.",))
    meanings = {
        "sun": ("sun gives Earth light and warmth",),
        "fun": ("Fun is enjoyment",),
        "fan": ("Here a fan is something that moves air",),
        "fin": ("A fin helps a fish move through water",),
        "fit": ("Shoes that fit are the right size",),
        "lit": ("A lamp lit the room means it made the room bright",),
        "lot": ("In a lot of shells, a lot means a large amount",),
        "log": ("A log is a thick piece of wood from a tree",),
    }
    for word, anchors in meanings.items():
        grounded(lines[f"reading4:builder:{word}:correct"], anchors)
    for previous, current, changed in zip(actual_words[:-1], actual_words[1:], CHANGED_POSITIONS, strict=True):
        positions = [index for index, (a, b) in enumerate(zip(previous, current, strict=True)) if a != b]
        require(positions == [changed], "Fourth reading chain changed the wrong or multiple letter positions.")

    passages = texts["passages"]
    require(isinstance(passages, list) and len(passages) == 2,
            "Two reviewed fourth reading connected texts are required.")
    for item, (identity, printed, question, choices) in zip(passages, PASSAGES, strict=True):
        shape(item, {"id", "text", "referenceCue", "questionCue", "hintCue", "choices"})
        require(item["id"] == identity and item["text"] == printed,
                "Fourth reading controlled place or hiding text differs.")
        require(set(re.findall(r"[A-Za-z]+", item["text"])) <= TEXT_WORDS
                and set(re.sub(r"[^a-z]", "", item["text"].lower())) <= INVENTORY,
                "Fourth reading text introduces an unreviewed token or spelling.")
        prefix = f"reading4:texts:{identity}"
        require(cue(item["referenceCue"], prefix + ":reference") == printed,
                "Fourth reading passage reference differs from the print.")
        require(cue(item["questionCue"], prefix + ":question") == question,
                "Fourth reading question differs from the reviewed place or object relation.")
        cue(item["hintCue"], prefix + ":hint")
        actual_choices = item["choices"]
        require(isinstance(actual_choices, list) and len(actual_choices) == 2,
                "Two reviewed fourth reading meaning choices are required.")
        for choice, (choice_id, choice_text, correct) in zip(actual_choices, choices, strict=True):
            shape(choice, {"id", "text", "correct", "feedbackCue"})
            require(type(choice["correct"]) is bool,
                    "Fourth reading answer correctness must be a boolean.")
            require((choice["id"], choice["text"], choice["correct"]) == (choice_id, choice_text, correct),
                    "Fourth reading answer or choice position differs from the stated text.")
            cue(choice["feedbackCue"], prefix + ":" + choice_id)
    # Place and object relations are checked separately from the answer flags.
    # Feedback cannot be silently swapped with another valid-looking text.
    text_grounding = {
        "gus-fan:hint": ("In the second sentence, it means the fan", "words after set it", "find the place"),
        "gus-fan:log": ("These lines do not say on a log", "second sentence", "place after set it"),
        "gus-fan:mat": ("Gus set it on a mat", "it means the fan", "on a mat in the second sentence"),
        "gus-lid:hint": ("Find Gus in the second sentence", "words after hid", "find the object"),
        "gus-lid:lid": ("Gus hid a lid", "a lid after hid in the second sentence", "A lid is a cover for a container"),
        "gus-lid:fan": ("These lines do not say Gus hid a fan", "second sentence", "object after hid"),
    }
    for suffix, anchors in text_grounding.items():
        grounded(lines["reading4:texts:" + suffix], anchors)
    require(used == set(lines), "Fourth reading has an unreferenced or missing narration cue.")
    return lines.copy()
