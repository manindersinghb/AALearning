"""Validate the first reading unit and collect ordinary text-mode narration."""
import re


def reading_catalog(data):
    def require(condition, message):
        if not condition:
            raise ValueError(message)

    def shape(item, fields):
        require(isinstance(item, dict) and set(item) == set(fields), "Reading record fields differ from the authored contract.")

    def text(item):
        require(isinstance(item, str) and bool(item.strip()), "Reading text is empty.")

    shape(data, {"graphemes", "lines", "sounds", "builder", "texts"})
    lines = data["lines"]
    require(isinstance(lines, dict) and len(lines) == 49, "Expected forty-nine reading cues.")
    for cue, line in lines.items():
        require(bool(re.fullmatch(r"reading:[a-z0-9-]+(?::[a-z0-9-]+)+", cue)), "Invalid reading namespace.")
        text(line)
        require(not re.search(r"/[a-zæɪə]+/", line, re.I), "Phoneme payloads are not validated narration.")
    used = set()

    def cue(key):
        require(isinstance(key, str) and key in lines, "Missing reading cue.")
        used.add(key)
        return lines[key]

    def word_reference(key, word):
        require(cue(key) == word.capitalize() + ".", "Whole-word reference differs from its target.")

    inventory = ["m", "a", "s", "t", "p", "i", "n"]
    require(isinstance(data["graphemes"], list) and len(data["graphemes"]) == len(inventory), "Reading inventory incomplete.")
    for item, letter in zip(data["graphemes"], inventory, strict=True):
        shape(item, {"letter", "capital", "referenceCue"})
        require(item["letter"] == letter and item["capital"] == letter.upper(), "Letter forms differ.")
        reference = cue(item["referenceCue"])
        require(bool(re.fullmatch(r"[A-Z][a-z]+\.", reference)) and letter in reference.lower(), "Reference must be a whole word containing its letter.")
    base = {"id", "title", "objective", "introCue", "coachText"}
    sounds, builder, texts = (data[key] for key in ("sounds", "builder", "texts"))
    for unit, extra, identity in ((sounds, {"letters", "rounds"}, "reading-sound-links"), (builder, {"newLetters", "rounds"}, "reading-blend-and-build"), (texts, {"passages"}, "reading-short-text")):
        shape(unit, base | extra)
        require(unit["id"] == identity, "Reading unit identity differs.")
        for key in ("title", "objective", "coachText"):
            text(unit[key])
        cue(unit["introCue"])
    require(sounds["letters"] == inventory[:4] and builder["newLetters"] == inventory[4:], "Reading sequence changed.")
    expected_sounds = [("mat", "first", "m"), ("am", "first", "a"), ("sat", "first", "s"), ("at", "last", "t")]
    require(isinstance(sounds["rounds"], list) and len(sounds["rounds"]) == 4, "Four sound links required.")
    for item, expected in zip(sounds["rounds"], expected_sounds, strict=True):
        shape(item, {"id", "word", "referenceCue", "position", "choices", "answer", "promptCue", "hintCue", "correctCue"})
        require((item["word"], item["position"], item["answer"]) == expected, "Sound answer does not match the authored position.")
        require(isinstance(item["choices"], list) and len(item["choices"]) == len(set(item["choices"])) == 3 and set(item["choices"]) <= set(inventory[:4]) and item["answer"] in item["choices"], "Invalid sound choices.")
        word_reference(item["referenceCue"], item["word"])
        for key in ("promptCue", "hintCue", "correctCue"):
            cue(item[key])
    expected_words = ["am", "at", "mat", "sat", "pat", "pan", "pin", "tin"]
    require(isinstance(builder["rounds"], list) and len(builder["rounds"]) == len(expected_words), "Eight word-building rounds required.")
    for item, word in zip(builder["rounds"], expected_words, strict=True):
        shape(item, {"id", "word", "referenceCue", "tiles", "hintCue", "correctCue"})
        require(item["word"] == word, "Controlled word sequence differs.")
        tiles = item["tiles"]
        require(isinstance(tiles, list) and all(isinstance(tile, str) for tile in tiles) and len(tiles) == len(set(tiles)) and set(word) < set(tiles) <= set(inventory), "Word tiles must be solvable with an introduced distractor.")
        word_reference(item["referenceCue"], word)
        cue(item["hintCue"]); cue(item["correctCue"])
    passages = texts["passages"]
    require(isinstance(passages, list) and len(passages) == 2, "Two connected texts required.")
    expected_passages = [("sam-pam", "Sit, Sam. Sam sat. Sit, Pam. Pam sat.", "Who sat first?", "Sam"), ("sam-tim", "Sit, Sam. Sam sat. Sit, Tim. Tim sat.", "Who sat last?", "Tim")]
    for item, (identity, passage, question, answer) in zip(passages, expected_passages, strict=True):
        shape(item, {"id", "text", "referenceCue", "questionCue", "hintCue", "choices"})
        require(item["id"] == identity and item["text"] == passage, "Controlled text changed; review its taught patterns first.")
        require(cue(item["referenceCue"]) == passage and cue(item["questionCue"]) == question, "Reading reference/question differs.")
        cue(item["hintCue"])
        choices = item["choices"]
        require(isinstance(choices, list) and len(choices) == 2, "Two comprehension choices required.")
        correct = []
        for choice in choices:
            shape(choice, {"id", "text", "correct", "feedbackCue"})
            require(isinstance(choice["correct"], bool), "Choice correctness must be explicit.")
            cue(choice["feedbackCue"])
            if choice["correct"]:
                correct.append(choice["text"])
        require(correct == [answer], "Comprehension answer differs from the stated event order.")
        require(len({choice["id"] for choice in choices}) == 2 and {choice["text"] for choice in choices} == set(re.findall(r"([A-Z][a-z]+) sat\.", passage)), "Comprehension choices must name the two stated sitters.")
    require(used == set(lines), "Unreferenced reading audio or a missing cue.")
    return lines.copy()
