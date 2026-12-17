"""Guard the authored print-first word/picture pilot before text-mode synthesis."""
from collections import Counter
import re


PICTURES = [
    ("map", "A folded sheet shows winding paths and a marked destination."),
    ("pig", "A pink farm animal has a round snout, pointed ears and a curly tail."),
    ("pot", "A leafy plant grows from soil in a round clay container."),
    ("sad", "A face has a downturned mouth and a small tear beside one eye."),
    ("cat", "An animal has pointed ears, whiskers and a long curled tail."),
    ("cap", "A blue hat has a rounded top and a short brim."),
    ("mat", "A small striped floor covering lies flat with fringe at its edges."),
    ("gap", "Two upright blocks stand apart with open space and small arrows below."),
    ("pin", "A slender metal needle has a round red head and a sharp point."),
    ("dig", "A child uses a small spade to move soil beside a hole."),
    ("sit", "A child rests on a chair with bent knees and feet on the ground."),
    ("mop", "Long cleaning strands hang from a tilted handle beside a small puddle."),
    ("dot", "One solid round mark stands alone."),
]


def print_first_words_catalog(data):
    def require(condition, message):
        if not condition:
            raise ValueError(message)

    def shape(item, fields):
        require(isinstance(item, dict) and set(item) == set(fields), "Print-first record fields differ from the authored contract.")

    def text(value):
        require(isinstance(value, str) and bool(value.strip()), "Print-first text is empty.")

    shape(data, {"id", "title", "objective", "introCue", "guidedIntroCue", "freshIntroCue", "endingCue", "coachText", "pictureIds", "pictures", "lines", "model", "guided", "freshPool", "blueprint"})
    require(data["id"] == "print-first-word-pictures", "Print-first unit identity differs.")
    for key in ("title", "objective", "coachText"):
        text(data[key])
    lines = data["lines"]
    require(isinstance(lines, dict) and len(lines) == 42, "Expected forty-two ordinary print-first cue lines.")
    for key, line in lines.items():
        require(isinstance(key, str) and bool(re.fullmatch(r"printword:[a-z0-9-]+(?::[a-z0-9-]+)*", key)), "Invalid printword namespace.")
        text(line)
        require(not re.search(r"[/<>]|[\u0250-\u02ffæ]", line), "Phoneme/markup payload is not ordinary narration.")
    used = set()

    def cue(actual, expected):
        require(isinstance(actual, str) and actual == expected and actual in lines, "Print-first cue is missing or linked to a different task.")
        used.add(actual)
        return lines[actual]

    def word_reference(actual, word):
        require(cue(actual, f"printword:word:{word}") == word.capitalize() + ".", "Whole-word reference differs from the printed target.")

    picture_ids = [item[0] for item in PICTURES]
    require(data["pictureIds"] == picture_ids, "The thirteen supported picture identities differ.")
    require(isinstance(data["pictures"], list) and len(data["pictures"]) == len(PICTURES), "Picture descriptions are incomplete.")
    for item, (identity, description) in zip(data["pictures"], PICTURES, strict=True):
        shape(item, {"id", "description"})
        require(item["id"] == identity and item["description"] == description, "Picture identity/description differs; review the matching artwork.")
        require(not set(re.findall(r"[a-z]+", description.lower())) & set(picture_ids), "Picture descriptions must not repeat printed target tokens.")
    for field, identity in (("introCue", "intro"), ("guidedIntroCue", "guided-intro"), ("freshIntroCue", "fresh-intro"), ("endingCue", "ending")):
        cue(data[field], f"printword:{identity}")

    model = data["model"]
    shape(model, {"word", "picture", "referenceCue", "explanationCue"})
    require(model["word"] == model["picture"] == "map", "The map model must match its picture.")
    word_reference(model["referenceCue"], "map")
    cue(model["explanationCue"], "printword:model:map")

    inventory = set("mastpinocdg")
    guided = [("pig", ["pig", "pin"]), ("pot", ["dot", "pot"]), ("sad", ["sad", "sit"])]
    fresh = [("cat", ["cap", "cat"]), ("cap", ["cap", "gap"]), ("mat", ["map", "mat"]), ("gap", ["gap", "cap"]), ("pin", ["pig", "pin"]), ("dig", ["dig", "sit"]), ("sit", ["sit", "sad"]), ("mop", ["mop", "map"]), ("dot", ["pot", "dot"])]
    identities = set()
    phase_words = []
    for key, prefix, contract in (("guided", "guided", guided), ("freshPool", "fresh", fresh)):
        rounds = data[key]
        require(isinstance(rounds, list) and len(rounds) == len(contract), "Print-first phase target count differs.")
        words = set()
        for item, (word, choices) in zip(rounds, contract, strict=True):
            shape(item, {"id", "word", "vowel", "answer", "choices", "referenceCue", "hintCue", "correctCue"})
            require(item["word"] == item["answer"] == word and item["vowel"] == word[1] and item["id"] == f"{prefix}-{word}", "Print-first word, answer, vowel or identity differs.")
            require(item["id"] not in identities and word not in words and len(word) == 3 and set(word) <= inventory, "Print-first targets must be distinct introduced-letter words.")
            identities.add(item["id"]); words.add(word)
            actual = item["choices"]
            require(isinstance(actual, list) and len(actual) == 2 and all(isinstance(value, str) for value in actual), "Exactly two picture choices required.")
            require(actual == choices and len(set(actual)) == 2 and set(actual) <= set(picture_ids) and actual.count(word) == 1, "Picture choices must be distinct, authored and contain exactly one target.")
            word_reference(item["referenceCue"], word)
            cue(item["hintCue"], f"printword:{word}:hint")
            cue(item["correctCue"], f"printword:{word}:correct")
        phase_words.append(words)
    require(not phase_words[0] & phase_words[1] and model["word"] not in phase_words[0] | phase_words[1], "Model, guided and fresh targets must remain separate.")
    require({model["word"]} | phase_words[0] | phase_words[1] == set(picture_ids), "Target/picture inventory differs.")
    teaching_cues = [data["introCue"], data["guidedIntroCue"], data["freshIntroCue"], model["referenceCue"], model["explanationCue"]]
    teaching_cues.extend(item[field] for item in data["guided"] for field in ("referenceCue", "hintCue", "correctCue"))
    for key in teaching_cues:
        require(not set(re.findall(r"[a-z]+", lines[key].lower())) & phase_words[1], "Teaching narration must not reveal a fresh printed target token.")
    require(data["blueprint"] == ["a", "a", "i", "i", "o"], "Fresh form must retain the two-a/two-i/one-o blueprint.")
    pool_counts = Counter(item["vowel"] for item in data["freshPool"])
    required_counts = Counter(data["blueprint"])
    require(set(pool_counts) == set(required_counts) and all(pool_counts[vowel] > count for vowel, count in required_counts.items()), "Fresh blueprint must be solvable with larger vowel pools for another form.")
    require(used == set(lines), "Unreferenced print-first narration or a missing cue.")
    return lines.copy()
