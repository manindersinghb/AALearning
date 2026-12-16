"""Validate the cumulative second reading unit before ordinary-text synthesis."""
import re


def reading_extension_catalog(data):
    def require(condition, message):
        if not condition:
            raise ValueError(message)

    def shape(item, fields):
        require(isinstance(item, dict) and set(item) == set(fields), "Reading extension record fields differ.")

    def text(value):
        require(isinstance(value, str) and bool(value.strip()), "Reading extension text is empty.")

    def unique_strings(items, count, label):
        require(isinstance(items, list) and len(items) == count and all(isinstance(item, str) for item in items), label)
        require(len(set(items)) == count, label)

    shape(data, {"graphemes", "lines", "sounds", "builder", "texts"})
    lines = data["lines"]
    require(isinstance(lines, dict) and len(lines) == 50, "Expected fifty reading extension cues.")
    for key, line in lines.items():
        require(isinstance(key, str) and bool(re.fullmatch(r"reading2:[a-z0-9-]+(?::[a-z0-9-]+)+", key)), "Invalid reading2 namespace.")
        text(line)
        # Adult-only coachText may explain sound values; no such payload is narrated.
        require(not re.search(r"[/<>]|[\u0250-\u02ffæ]", line), "Raw phoneme/markup payload is not ordinary narration.")
    used = set()

    def cue(key):
        require(isinstance(key, str) and key in lines, "Missing reading extension cue.")
        used.add(key)
        return lines[key]

    def named_cue(actual, expected):
        require(actual == expected, "Reading extension cue is linked to a different task.")
        return cue(actual)

    def word_reference(key, word):
        require(named_cue(key, f"reading2:word:{word}") == word.capitalize() + ".", "Whole-word reference differs from target.")

    known = set("mastpin")
    new = ["o", "c", "d", "g"]
    inventory = known | set(new)
    examples = [("o", "pot"), ("c", "cat"), ("d", "dig"), ("g", "gap")]
    require(isinstance(data["graphemes"], list) and len(data["graphemes"]) == 4, "Four new letter links required.")
    for item, (letter, word) in zip(data["graphemes"], examples, strict=True):
        shape(item, {"letter", "capital", "referenceCue"})
        require(item["letter"] == letter and item["capital"] == letter.upper(), "New letter/case pair differs.")
        word_reference(item["referenceCue"], word)

    base = {"id", "title", "objective", "introCue", "coachText"}
    sounds, builder, texts = (data[key] for key in ("sounds", "builder", "texts"))
    for unit, extra, kind, identity in ((sounds, {"letters", "rounds"}, "sounds", "reading2-sound-links"), (builder, {"newLetters", "rounds"}, "builder", "reading2-blend-and-build"), (texts, {"passages"}, "texts", "reading2-short-text")):
        shape(unit, base | extra)
        require(unit["id"] == identity, "Reading extension unit identity differs.")
        for key in ("title", "objective", "coachText"):
            text(unit[key])
        named_cue(unit["introCue"], f"reading2:{kind}:intro")
    require(sounds["letters"] == new and builder["newLetters"] == new, "New letter sequence differs.")

    expected_sounds = [("pot", "middle", "o"), ("cat", "first", "c"), ("dig", "first", "d"), ("gap", "first", "g")]
    require(isinstance(sounds["rounds"], list) and len(sounds["rounds"]) == 4, "Four extension sound rounds required.")
    answer_positions = set()
    for item, expected in zip(sounds["rounds"], expected_sounds, strict=True):
        shape(item, {"id", "word", "referenceCue", "position", "choices", "answer", "promptCue", "hintCue", "correctCue"})
        word, position, answer = expected
        require((item["word"], item["position"], item["answer"]) == expected and item["id"] == f"{position}-in-{word}", "Sound target or position differs.")
        unique_strings(item["choices"], 3, "Three distinct introduced sound choices required.")
        require(set(item["choices"]) <= inventory and answer in item["choices"], "Sound choice uses an untaught letter or omits its answer.")
        answer_positions.add(item["choices"].index(answer))
        word_reference(item["referenceCue"], word)
        for field, suffix in (("promptCue", "prompt"), ("hintCue", "hint"), ("correctCue", "correct")):
            named_cue(item[field], f"reading2:sounds:{word}:{suffix}")
    require(len(answer_positions) > 1, "Sound answer positions must vary.")

    words = ["dot", "pot", "pod", "cod", "cot", "cat", "cap", "gap"]
    require(isinstance(builder["rounds"], list) and len(builder["rounds"]) == len(words), "Eight extension spelling rounds required.")
    for item, word in zip(builder["rounds"], words, strict=True):
        shape(item, {"id", "word", "referenceCue", "tiles", "hintCue", "correctCue"})
        require(item["id"] == f"build-{word}" and item["word"] == word and set(word) <= inventory, "Controlled spelling chain differs.")
        unique_strings(item["tiles"], 4, "Spelling needs four distinct single-letter tiles.")
        require(set(word) < set(item["tiles"]) <= inventory, "Spelling tiles are unsolvable or use an untaught distractor.")
        word_reference(item["referenceCue"], word)
        named_cue(item["hintCue"], f"reading2:builder:{word}:hint")
        named_cue(item["correctCue"], f"reading2:builder:{word}:correct")
    require(all(sum(a != b for a, b in zip(previous, word, strict=True)) == 1 for previous, word in zip(words, words[1:])), "Spelling chain must change one letter per step.")

    passages = texts["passages"]
    require(isinstance(passages, list) and len(passages) == 2, "Two extension connected texts required.")
    contracts = [("dan-sam", "Dan can dig. Sam can mop. Dan can sit.", "Who can dig?", ["Dan", "Sam"], "Dan"), ("sam-pam", "Sam can dig. Pam can mop. Pam can sit.", "Who can sit?", ["Sam", "Pam"], "Pam")]
    dictionary = {"Dan", "Sam", "Pam", "can", "dig", "mop", "sit"}
    for item, (identity, passage, question, names, answer) in zip(passages, contracts, strict=True):
        shape(item, {"id", "text", "referenceCue", "questionCue", "hintCue", "choices"})
        require(item["id"] == identity and item["text"] == passage, "Controlled ability text changed; review its spelling demands.")
        require(set(re.findall(r"[A-Za-z]+", passage)) <= dictionary and set(re.sub(r"[^a-z]", "", passage.lower())) <= inventory, "Untaught spelling in controlled text.")
        require(named_cue(item["referenceCue"], f"reading2:texts:{identity}:reference") == passage, "Text reference differs.")
        require(named_cue(item["questionCue"], f"reading2:texts:{identity}:question") == question, "Text question differs from the authored ability.")
        named_cue(item["hintCue"], f"reading2:texts:{identity}:hint")
        choices = item["choices"]
        require(isinstance(choices, list) and len(choices) == 2, "Two named-person choices required.")
        correct = []
        for choice, name in zip(choices, names, strict=True):
            shape(choice, {"id", "text", "correct", "feedbackCue"})
            require(choice["id"] == name.lower() and choice["text"] == name and isinstance(choice["correct"], bool), "Named-person choice or correctness differs.")
            named_cue(choice["feedbackCue"], f"reading2:texts:{identity}:{name.lower()}")
            if choice["correct"]:
                correct.append(name)
        require(correct == [answer], "Comprehension answer differs from the person's stated ability.")
    require(used == set(lines), "Unreferenced reading extension audio or a missing cue.")
    return lines.copy()
