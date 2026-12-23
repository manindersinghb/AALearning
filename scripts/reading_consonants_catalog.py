"""Validate the fifth cumulative reading unit before ordinary-text synthesis.

The inventory, spelling trail, literal relations and semantic support below were
reviewed independently of source answer flags and tile solutions. Exact support
also rejects appended contradictions that happen to retain the right keywords.
Adult phoneme models remain visible; they never enter the narration catalog.
"""
import re


BASELINE_LETTERS = frozenset("mastpinocdgebhufl")
NEW_LETTERS = ["r", "k", "v"]
INVENTORY = BASELINE_LETTERS | frozenset(NEW_LETTERS)
SOUNDS = (("ram", "first", "r"), ("kit", "first", "k"), ("van", "first", "v"))
ANSWER_POSITIONS = (1, 2, 0)
WORDS = ("ram", "ran", "van", "fan", "fin", "fit", "kit", "kid")
CHANGED_POSITIONS = (2, 0, 0, 1, 2, 0, 2)
PASSAGES = (
    (
        "red-van", "Kim had a red van. Rob hid a bag in it. Kim sat.", "Where did Rob hide the bag?",
        (("van", "in a van", True), ("log", "on a log", False)),
    ),
    (
        "kim-cap", "Rob hid a kit in a van. Kim hid a cap in a bag. Rob sat.", "What did Kim hide?",
        (("kit", "a kit", False), ("cap", "a cap", True)),
    ),
)
TEXT_WORDS = frozenset({"Kim", "Rob", "had", "a", "red", "van", "hid", "bag", "in", "it", "sat", "kit", "cap"})


# Reviewed ordinary-text teaching. Do not replace this contract by reading the
# JSON under validation: agreeing with its own answer key cannot establish truth.
REVIEWED_LINES = {
    **{f"reading5:word:{word}": word.capitalize() + "." for word in WORDS},
    "reading5:sounds:intro": (
        "Let's add three more letter links. Hear the whole words, then ask your grown-up "
        "to model each first sound before you choose."
    ),
    "reading5:sounds:ram:prompt": (
        "Hear the whole word ram. Which letter shows its first sound? Your grown-up can model that sound."
    ),
    "reading5:sounds:ram:hint": (
        "Listen at the start of ram. Ask your grown-up to model the first sound "
        "without adding a vowel or using a letter name."
    ),
    "reading5:sounds:ram:correct": (
        "This letter shows the first sound in ram. Start with your grown-up's model, then blend the whole word."
    ),
    "reading5:sounds:kit:prompt": (
        "Hear the whole word kit. Which letter in the spelling kit shows its first sound? "
        "Your grown-up can model that sound."
    ),
    "reading5:sounds:kit:hint": (
        "Listen at the start of kit. Ask your grown-up to model the quick first sound "
        "without adding a vowel. Think of the spelling kit."
    ),
    "reading5:sounds:kit:correct": (
        "In the spelling kit, this letter shows the first sound. Kit and cat begin with the same sound, "
        "with different first letters. Blend with your grown-up."
    ),
    "reading5:sounds:van:prompt": (
        "Hear the whole word van. Which letter shows its first sound? Your grown-up can model that sound."
    ),
    "reading5:sounds:van:hint": (
        "Compare the starts of van and fan with your grown-up. The first sound in van uses voice; "
        "the first sound in fan has air without voice."
    ),
    "reading5:sounds:van:correct": (
        "This letter shows the first sound in van. It uses voice as air flows. "
        "Blend the whole word with your grown-up."
    ),
    "reading5:builder:intro": (
        "Let's build a word trail from ram to kid. Hear each whole word, choose its letters, "
        "then blend with your grown-up. Each next word changes one letter."
    ),
    "reading5:builder:ram:hint": (
        "Ram has three sounds. Listen at the start, in the middle, and at the end. "
        "Build from left to right with your grown-up."
    ),
    "reading5:builder:ram:correct": (
        "You built ram. Here a ram is an adult male sheep. "
        "Point to the three letters and blend with your grown-up."
    ),
    "reading5:builder:ran:hint": (
        "Compare ran with ram. Keep the first two letters. Change the last letter for the sound at the end of ran."
    ),
    "reading5:builder:ran:correct": (
        "You built ran. The last letter changed from ram. Ran is the past of run: "
        "it tells about running that happened earlier. Blend both words."
    ),
    "reading5:builder:van:hint": (
        "Compare van with ran. Keep the last two letters. "
        "Change the first letter for the voiced sound at the start of van."
    ),
    "reading5:builder:van:correct": (
        "You built van. The first letter changed from ran. "
        "A van is a road vehicle that can carry people or things. Blend both words."
    ),
    "reading5:builder:fan:hint": (
        "Compare fan with van. Keep the last two letters. "
        "Change the first letter for the sound with air without voice at the start of fan."
    ),
    "reading5:builder:fan:correct": (
        "You built fan. The first letter changed from van. "
        "Here a fan is something that moves air. Blend both words."
    ),
    "reading5:builder:fin:hint": (
        "Compare fin with fan. Keep the first and last letters. "
        "Change the middle letter for the middle sound from sit."
    ),
    "reading5:builder:fin:correct": (
        "You built fin. The middle letter changed from fan. "
        "A fin is a fish part that helps it move through water. Blend both words."
    ),
    "reading5:builder:fit:hint": (
        "Compare fit with fin. Keep the first two letters. "
        "Change the last letter for the quick sound at the end of hat."
    ),
    "reading5:builder:fit:correct": (
        "You built fit. The last letter changed from fin. Shoes that fit are the right size. Blend both words."
    ),
    "reading5:builder:kit:hint": (
        "Compare kit with fit. Keep the last two letters. "
        "Change the first letter for the sound at the start of kit, using the spelling kit."
    ),
    "reading5:builder:kit:correct": (
        "You built kit. The first letter changed from fit. "
        "A kit is a group of things for an activity, like an art kit. Blend both words."
    ),
    "reading5:builder:kid:hint": (
        "Compare kid with kit. Keep the first two letters. "
        "Change the last letter for the sound at the end of kid."
    ),
    "reading5:builder:kid:correct": (
        "You built kid. The last letter changed from kit. Here kid means a child. Blend both words."
    ),
    "reading5:texts:intro": (
        "Try these short lines with a grown-up. First, use other people and objects to explain hid and in it. "
        "Read the print, then find the clue for the question. "
        "Hear these lines whenever you want a whole-text model."
    ),
    "reading5:texts:red-van:reference": "Kim had a red van. Rob hid a bag in it. Kim sat.",
    "reading5:texts:red-van:question": "Where did Rob hide the bag?",
    "reading5:texts:red-van:hint": (
        "In the second sentence, it means the van from the first sentence. "
        "Read in it with your grown-up to find the place."
    ),
    "reading5:texts:red-van:van": (
        "Rob hid a bag in it. Here it means the van. "
        "Point to in it in the second sentence: the bag was hidden in a van."
    ),
    "reading5:texts:red-van:log": (
        "These lines do not say on a log. Read in it in the second sentence, "
        "then look back to the van in the first sentence."
    ),
    "reading5:texts:kim-cap:reference": "Rob hid a kit in a van. Kim hid a cap in a bag. Rob sat.",
    "reading5:texts:kim-cap:question": "What did Kim hide?",
    "reading5:texts:kim-cap:hint": (
        "Find Kim in the second sentence. Read the words after hid with your grown-up to find the object."
    ),
    "reading5:texts:kim-cap:kit": (
        "Rob hid a kit, but the question asks about Kim. Read the second sentence to find what Kim hid."
    ),
    "reading5:texts:kim-cap:cap": (
        "Kim hid a cap in a bag. Point to a cap after hid in the second sentence. A cap is a kind of hat."
    ),
}


# Visible adult support was jointly reviewed with the content owner. IPA stays
# here, outside REVIEWED_LINES; this mapping is never returned for synthesis.
REVIEWED_COACH = {
    "sounds": (
        "Grown-up support: review all twenty links: m, a, s, t, p, i, n, o, c, d, g, e, b, h, u, f, l, r, k and v. "
        "Introduce r/R using the first sound of ram, k/K using the first sound of kit, and v/V using the first sound of van. "
        "Here r represents /r/, k represents /k/ and v represents /v/ in the General American references. "
        "Model the first sound in ram naturally without prescribing one tongue position for r. "
        "Model k briefly without an added vowel. Both k in kit and c in cat can represent /k/: "
        "hearing the sound alone does not uniquely choose a spelling. Ask about the written spelling kit; "
        "c is deliberately excluded from that round's choices. "
        "Model v with a gentle flow of air between the upper teeth and lower lip while using voice; "
        "compare f, which has air without voice. Do not add uh or say a letter name. "
        "These clips say whole words, not isolated phonemes. Letters can have other values in later patterns. "
        "Respect home accents and point to written letters without asking a child to change their home accent. "
        "This activity checks a letter choice and does not assess speech or accent."
    ),
    "builder": (
        "Grown-up support: review all twenty links: m, a, s, t, p, i, n, o, c, d, g, e, b, h, u, f, l, r, k and v. "
        "Review the first sounds in ram, kit and van without an added uh or a letter name. "
        "Both k in kit and c in cat can represent the same sound; these target spellings use k in kit and kid. "
        "Do not infer a unique sound-to-spelling rule. Contrast voiced v in van with f in fan, which has air without voice. "
        "The chain is ram, ran, van, fan, fin, fit, kit, kid; each step changes one letter. "
        "Here ram means an adult male sheep, ran is the past of run, and a van is a road vehicle that can carry people or things. "
        "Explain a fan as an object that moves air, a fin as a fish part that helps it move, and fit as being the right size. "
        "A kit is a group of things for an activity, such as an art kit. "
        "Use a picture of a child-safe art kit; no actual tools are needed. "
        "Here kid means a child rather than a young goat. "
        "Meanings and example phrases use richer adult-supported language beyond the target spellings. "
        "Respect home accents; model the General American whole-word references without prescribing one tongue position for r. "
        "Whole-word clips do not isolate sounds. Build from left to right, point and blend with the grown-up. "
        "This is spelling/encoding practice, not evidence of unseen decoding. Correct tiles do not measure pronunciation or fluency."
    ),
    "texts": (
        "Grown-up support: review all twenty links: m, a, s, t, p, i, n, o, c, d, g, e, b, h, u, f, l, r, k and v. "
        "Introduce the names Kim and Rob aloud, bridge capital K and R to lowercase k and r, "
        "and explain that names start with capitals and periods end sentences. "
        "Review red as a color, van as a road vehicle, bag as a container, kit as a group of things for an activity, "
        "and cap as a kind of hat. Use a picture of a child-safe art kit; no actual tools are needed. "
        "Explain had as possessed earlier, hid as the past of hide and sat as the past of sit. "
        "In the first scene, it refers to the van, the only possible container introduced before that sentence; "
        "the bag is the thing being hidden, not its own hiding place. "
        "Link in it back to the first sentence without inventing another place or claiming where the bag still is. "
        "In the second scene, track Rob and Kim separately: they hide different objects. "
        "In and it are two-sound VC words with introduced links. "
        "Functional article a is separately modeled in a whole phrase such as a van: "
        "it helps name one thing and often has a reduced vowel in connected speech, "
        "not the short-a sound from hat or the letter name. It is not a CVC decoding target. "
        "Connected had can reduce; in it can link across word boundaries and the final written t in sat or it "
        "can sound different in natural American speech. Point to the separate printed words while modeling naturally. "
        "Before reading, demonstrate hid and in it with unrelated people and objects without revealing either answer "
        "or connecting these story objects to their places. "
        "Coaching and questions use richer supported language outside the controlled child print. "
        "Try the print before Hear these lines; adult help, hints and references remain available. "
        "These original scenes are not proof of unseen reading or measured performance. "
        "A correct choice does not show independent reading, and listening to a reference does not measure decoding, speech or fluency. "
        "Respect home accents; model the General American references without prescribing one tongue position for r. "
        "Ask the child to point to the stated hiding place or object; do not infer where either hidden object still is."
    ),
}


def reading_consonants_catalog(data) -> dict:
    def require(condition, message):
        if not condition:
            raise ValueError(message)

    def shape(item, fields):
        require(isinstance(item, dict) and set(item) == fields,
                "Fifth reading record fields differ from the reviewed contract.")

    def text(value):
        require(isinstance(value, str) and bool(value.strip()) and value == value.strip(),
                "Fifth reading text must be nonempty trimmed text.")

    def no_assessment_claim(value):
        require(not re.search(
            r"\b(?:I|we) (?:heard you|can hear you|listened to your answer)\b"
            r"|\byour (?:pronunciation|fluency|reading) (?:score|accuracy)\b"
            r"|\byou (?:spoke|read) (?:it )?(?:fluently|independently|perfectly)\b"
            r"|\b(?:this|your answer|a correct choice) (?:proves|shows) (?:that )?you (?:can read|decoded|read independently)\b",
            value, re.I), "Fifth reading choices must not infer speech or independent reading.")

    def ordinary(value):
        text(value)
        require(not re.search(r"[/<>\[\]]|[\u0250-\u02ffæ]", value),
                "Fifth reading narration needs ordinary text, not phonemes or markup.")
        no_assessment_claim(value)

    shape(data, {"graphemes", "lines", "sounds", "builder", "texts"})
    lines = data["lines"]
    require(isinstance(lines, dict) and len(lines) == 46,
            "Expected forty-six fifth reading narration cues.")
    for key, value in lines.items():
        require(isinstance(key, str) and bool(re.fullmatch(r"reading5:[a-z0-9-]+(?::[a-z0-9-]+)+", key)),
                "Fifth reading cue must use its own namespace.")
        ordinary(value)
        if not key.startswith("reading5:word:"):
            require(len(re.findall(r"[A-Za-z]+", value)) >= 3,
                    "Fifth reading narration must not be an isolated sound or letter.")
    require(set(lines) == set(REVIEWED_LINES),
            "Fifth reading cue roles differ from the reviewed catalog.")
    for key, expected in REVIEWED_LINES.items():
        require(lines[key] == expected,
                "Fifth reading narration differs from its independently reviewed meaning or support.")
    used = set()

    def cue(actual, expected):
        require(isinstance(actual, str) and actual == expected and actual in lines,
                "Fifth reading cue is missing or linked to another task or role.")
        used.add(actual)
        return lines[actual]

    def word_reference(actual, word):
        require(cue(actual, f"reading5:word:{word}") == word.capitalize() + ".",
                "Fifth reading whole-word reference differs from its target.")

    def single_letters(items, count):
        require(isinstance(items, list) and len(items) == count
                and all(isinstance(item, str) and bool(re.fullmatch(r"[a-z]", item)) for item in items),
                "Fifth reading choices need distinct lowercase single-letter strings.")
        require(len(set(items)) == count and set(items) <= INVENTORY,
                "Fifth reading choices repeat a letter or use an untaught letter.")

    graphemes = data["graphemes"]
    require(isinstance(graphemes, list) and len(graphemes) == 3,
            "Exactly three new letter links are required.")
    require(len(BASELINE_LETTERS) == 17 and len(INVENTORY) == 20,
            "Fifth reading inventory must add exactly r, k and v to seventeen reviewed letters.")
    for item, (word, _, letter) in zip(graphemes, SOUNDS, strict=True):
        shape(item, {"letter", "capital", "referenceCue"})
        require(item["letter"] == letter and item["capital"] == letter.upper(),
                "Fifth reading lowercase and capital links differ.")
        word_reference(item["referenceCue"], word)

    base = {"id", "title", "objective", "introCue", "coachText"}
    sounds, builder, texts = (data[key] for key in ("sounds", "builder", "texts"))
    for unit, extra, kind, identity in (
        (sounds, {"letters", "rounds"}, "sounds", "reading5-sound-links"),
        (builder, {"newLetters", "rounds"}, "builder", "reading5-blend-and-build"),
        (texts, {"passages"}, "texts", "reading5-short-text"),
    ):
        shape(unit, base | extra)
        require(unit["id"] == identity, "Fifth reading unit identity differs.")
        for field in ("title", "objective"):
            ordinary(unit[field])
        text(unit["coachText"])
        no_assessment_claim(unit["coachText"])
        require(unit["coachText"] == REVIEWED_COACH[kind],
                "Fifth reading adult support differs from its independently reviewed teaching.")
        cue(unit["introCue"], f"reading5:{kind}:intro")
    require(sounds["letters"] == NEW_LETTERS and builder["newLetters"] == NEW_LETTERS,
            "Fifth reading must introduce only r, k and v in the reviewed order.")

    sound_rounds = sounds["rounds"]
    require(isinstance(sound_rounds, list) and len(sound_rounds) == 3,
            "Three reviewed fifth reading sound choices are required.")
    for item, (word, position, answer), answer_index in zip(sound_rounds, SOUNDS, ANSWER_POSITIONS, strict=True):
        shape(item, {"id", "word", "referenceCue", "position", "choices", "answer", "promptCue", "hintCue", "correctCue"})
        require((item["word"], item["position"], item["answer"]) == (word, position, answer)
                and item["id"] == f"{position}-in-{word}",
                "Fifth reading sound target, letter or position differs.")
        single_letters(item["choices"], 3)
        require(item["choices"][answer_index] == answer,
                "Fifth reading sound answer is absent or in an unreviewed position.")
        require(word != "kit" or "c" not in item["choices"],
                "Kit sound choices must not offer c as an equally valid sound spelling.")
        word_reference(item["referenceCue"], word)
        for field, role in (("promptCue", "prompt"), ("hintCue", "hint"), ("correctCue", "correct")):
            cue(item[field], f"reading5:sounds:{word}:{role}")

    rounds = builder["rounds"]
    require(isinstance(rounds, list) and len(rounds) == 8,
            "Eight reviewed fifth reading spelling targets are required.")
    actual_words = []
    for item, word in zip(rounds, WORDS, strict=True):
        shape(item, {"id", "word", "referenceCue", "tiles", "hintCue", "correctCue"})
        require(item["id"] == f"build-{word}" and item["word"] == word,
                "Fifth reading spelling target or chain order differs.")
        single_letters(item["tiles"], 4)
        require(len(word) == len(set(word)) == 3 and set(word) < set(item["tiles"])
                and len(set(item["tiles"]) - set(word)) == 1,
                "Fifth reading spelling must contain its three target letters and one distractor.")
        actual_words.append(item["word"])
        word_reference(item["referenceCue"], word)
        cue(item["hintCue"], f"reading5:builder:{word}:hint")
        cue(item["correctCue"], f"reading5:builder:{word}:correct")
    for previous, current, changed in zip(actual_words[:-1], actual_words[1:], CHANGED_POSITIONS, strict=True):
        positions = [index for index, (a, b) in enumerate(zip(previous, current, strict=True)) if a != b]
        require(positions == [changed], "Fifth reading chain changed the wrong or multiple letter positions.")

    passages = texts["passages"]
    require(isinstance(passages, list) and len(passages) == 2,
            "Two reviewed fifth reading connected texts are required.")
    for item, (identity, printed, question, choices) in zip(passages, PASSAGES, strict=True):
        shape(item, {"id", "text", "referenceCue", "questionCue", "hintCue", "choices"})
        require(item["id"] == identity and item["text"] == printed,
                "Fifth reading controlled hiding-place or object text differs.")
        require(set(re.findall(r"[A-Za-z]+", item["text"])) <= TEXT_WORDS
                and set(re.sub(r"[^a-z]", "", item["text"].lower())) <= INVENTORY,
                "Fifth reading text introduces an unreviewed token or spelling.")
        prefix = f"reading5:texts:{identity}"
        require(cue(item["referenceCue"], prefix + ":reference") == printed,
                "Fifth reading passage reference differs from the print.")
        require(cue(item["questionCue"], prefix + ":question") == question,
                "Fifth reading question differs from the reviewed place or object relation.")
        cue(item["hintCue"], prefix + ":hint")
        actual_choices = item["choices"]
        require(isinstance(actual_choices, list) and len(actual_choices) == 2,
                "Two reviewed fifth reading meaning choices are required.")
        for choice, (choice_id, choice_text, correct) in zip(actual_choices, choices, strict=True):
            shape(choice, {"id", "text", "correct", "feedbackCue"})
            require(type(choice["correct"]) is bool,
                    "Fifth reading answer correctness must be a boolean.")
            require((choice["id"], choice["text"], choice["correct"]) == (choice_id, choice_text, correct),
                    "Fifth reading answer or choice position differs from the stated text.")
            cue(choice["feedbackCue"], prefix + ":" + choice_id)
    require(used == set(lines), "Fifth reading has an unreferenced or missing narration cue.")
    return lines.copy()
