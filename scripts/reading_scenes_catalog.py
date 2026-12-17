"""Validate the original controlled scene texts before ordinary-text synthesis."""
import re


CONTRACTS = (
    (
        "cat-on-sam",
        "Sam sat on a mat. A cat sat on Sam.",
        "Where did the cat sit?",
        (("on-sam", "on Sam", True), ("on-mat", "on a mat", False)),
    ),
    (
        "dan-cap-map",
        "Dan got a cap. Dan got a map. Dan sat.",
        "What did Dan get last?",
        (("cap", "a cap", False), ("map", "a map", True)),
    ),
    (
        "pam-tim-dig",
        "Pam can dig. Sam can mop. Pam and Tim can dig.",
        "Who can dig in the last sentence?",
        (("pam-tim", "Pam and Tim", True), ("pam-sam", "Pam and Sam", False)),
    ),
)


def reading_scenes_catalog(data):
    def require(condition, message):
        if not condition:
            raise ValueError(message)

    def shape(item, fields):
        require(isinstance(item, dict) and set(item) == fields, "Reading scenes record fields differ from the authored contract.")

    def text(value):
        require(isinstance(value, str) and bool(value.strip()), "Reading scenes text must be nonempty text.")

    shape(data, {"graphemes", "lines", "texts"})
    require(isinstance(data["graphemes"], list) and data["graphemes"] == [], "Reading scenes introduce no new letter links.")
    lines = data["lines"]
    require(isinstance(lines, dict) and len(lines) == 16, "Expected sixteen ordinary reading scenes cues.")
    for key, line in lines.items():
        require(isinstance(key, str) and bool(re.fullmatch(r"scenes:texts:[a-z0-9-]+(?::[a-z0-9-]+)*", key)), "Invalid scenes namespace.")
        text(line)
        require(not re.search(r"[/<>]|[\u0250-\u02ffæ]", line), "Phoneme or markup payload is not ordinary narration.")
    used = set()

    def cue(actual, expected):
        require(isinstance(actual, str) and actual == expected and actual in lines, "Reading scenes cue is missing or linked to a different task.")
        used.add(actual)
        return lines[actual]

    unit = data["texts"]
    shape(unit, {"id", "title", "objective", "introCue", "coachText", "passages"})
    require(unit["id"] == "reading-scene-texts", "Reading scenes unit identity differs.")
    for key in ("title", "objective", "coachText"):
        text(unit[key])
    cue(unit["introCue"], "scenes:texts:intro")
    passages = unit["passages"]
    require(isinstance(passages, list) and len(passages) == 3, "Three controlled scene passages required.")
    inventory = set("mastpinocdg")
    dictionary = {"Sam", "sat", "on", "a", "mat", "A", "cat", "Dan", "got", "cap", "map", "Pam", "can", "dig", "mop", "and", "Tim"}
    for passage, (identity, printed, question, choices) in zip(passages, CONTRACTS, strict=True):
        shape(passage, {"id", "text", "referenceCue", "questionCue", "hintCue", "choices"})
        text(passage["text"])
        require(passage["id"] == identity and passage["text"] == printed, "Controlled scene text changed; review its spelling and meaning demands.")
        require(set(re.findall(r"[A-Za-z]+", passage["text"])) <= dictionary, "Scene text uses a word outside the reviewed inventory.")
        require(set(re.sub(r"[^a-z]", "", passage["text"].lower())) <= inventory, "Scene text uses an untaught letter.")
        prefix = f"scenes:texts:{identity}"
        require(cue(passage["referenceCue"], prefix + ":reference") == printed, "Scene reference differs from the printed passage.")
        require(cue(passage["questionCue"], prefix + ":question") == question, "Scene question differs from the location, order or named-subject contract.")
        cue(passage["hintCue"], prefix + ":hint")
        actual_choices = passage["choices"]
        require(isinstance(actual_choices, list) and len(actual_choices) == 2, "Two authored scene choices required.")
        identities = set()
        correct = 0
        for choice, (choice_id, choice_text, choice_correct) in zip(actual_choices, choices, strict=True):
            shape(choice, {"id", "text", "correct", "feedbackCue"})
            text(choice["id"])
            text(choice["text"])
            require(choice["id"] not in identities, "Scene choice identities must be distinct.")
            identities.add(choice["id"])
            require(type(choice["correct"]) is bool, "Scene correctness must be a boolean.")
            require((choice["id"], choice["text"], choice["correct"]) == (choice_id, choice_text, choice_correct), "Scene choice or answer differs from the stated text.")
            cue(choice["feedbackCue"], prefix + ":" + choice_id)
            correct += int(choice["correct"])
        require(correct == 1, "Exactly one scene choice must answer the question.")
    require(used == set(lines), "Reading scenes contain an unreferenced or missing narration cue.")
    return lines.copy()
