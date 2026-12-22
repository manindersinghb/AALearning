"""Validate the reviewed description unit before ordinary-text narration.

Targets and follow-up meanings below are reviewed independently of JSON tile
orders. A source and solver that agree on a different answer are still rejected.
"""
from collections import Counter
import re


MODEL = "Rae puts the blue cup beside the jug."
TASKS = ("yellow-book", "striped-mugs", "long-scarf")
TARGETS = {
    "yellow-book": "Owen puts the yellow book on the shelf.",
    "striped-mugs": "The two striped mugs are on the tray.",
    "long-scarf": "The long red scarf hangs beside the coat.",
}
KINDS = {"yellow-book": "expand", "striped-mugs": "repair", "long-scarf": "expand"}
DISTRACTORS = {
    "yellow-book": Counter({"blue": 1, "under": 1}),
    "striped-mugs": Counter({"is": 1}),
    "long-scarf": Counter({"short": 1, "hang": 1, "under": 1}),
}
CONTEXTS = {
    "yellow-book": ("Owen takes a yellow book from a basket and puts it on the shelf.",
                    "A blue book stays in the basket."),
    "striped-mugs": ("Two striped mugs rest on a tray beside some plates.",
                     "include the number and pattern", "choose is or are"),
    "long-scarf": ("The blue scarf is short, and the red scarf is long.",
                   "A coat hangs next to the red scarf.",
                   "Use length, color and beside"),
}
HINTS = {
    "yellow-book": ("Begin Owen puts.", "the yellow book", "on the shelf", "Use both copies of the.",
                    "The blue book stays behind."),
    "striped-mugs": ("The two striped mugs", "Two mugs means more than one, so choose are.",
                     "on the tray"),
    "long-scarf": ("The long red scarf", "Length comes before color here.",
                   "Choose hangs for one scarf.", "Beside the coat tells its place.",
                   "Leave short, hang and under out"),
}
EXPLANATIONS = {
    "yellow-book": ("Yellow identifies the book he moves.", "On the shelf tells its new place.",
                    "Under the shelf would describe a different place."),
    "striped-mugs": ("Two tells how many, striped describes their pattern, and on the tray tells where.",
                     "Are matches more than one mug."),
    "long-scarf": ("Long and red describe the scarf.",
                   "Hangs fits one scarf, and beside names its place next to the coat."),
}
FOLLOW_CHOICES = {
    "yellow-book": (("on the shelf", True), ("the yellow book", False)),
    "striped-mugs": (("The striped mug are on the tray.", False),
                     ("The striped mug is on the tray.", True)),
    "long-scarf": (("The long scarf hangs beside the coat.", True),
                   ("The short scarf hangs beside the coat.", False)),
}
FOLLOW_QUESTIONS = {
    "yellow-book": "Your listener knows which book Owen moves but asks where he puts it. Which group of words answers that place question?",
    "striped-mugs": "Imagine one mug is taken away. Only one striped mug remains on the tray. Which new sentence matches the one mug that is still there?",
    "long-scarf": "Your listener cannot see the colors but can compare the scarves' lengths. Which sentence still identifies the same scarf using a detail they can use?",
}
FOLLOW_SUPPORT = {
    ("yellow-book", True): ("On the shelf answers where Owen puts the book.",
                            "The yellow book answers which object he moves."),
    ("yellow-book", False): ("The yellow book identifies the object.", "Your listener asks for its place."),
    ("striped-mugs", True): ("One mug uses mug and is. More than one uses mugs and are.",),
    ("striped-mugs", False): ("There is only one mug now.", "using is for the one remaining mug."),
    ("long-scarf", True): ("The long scarf still identifies the same scarf.",
                           "Its length helps this listener even without color."),
    ("long-scarf", False): ("Short describes the other scarf in this scene.",
                            "Keep the length of the scarf you described."),
}


def sentence_details_catalog(data) -> dict:
    def require(condition, message):
        if not condition:
            raise ValueError(message)

    def shape(item, fields):
        require(isinstance(item, dict) and set(item) == fields,
                "Description record fields differ from the reviewed contract.")

    def text(value):
        require(isinstance(value, str) and bool(value.strip())
                and value == value.strip(), "Description text must be nonempty trimmed text.")

    def ordinary(value):
        text(value)
        require(not re.search(r"[/<>\[\]]|[\u0250-\u02ffæ]", value),
                "Description narration requires ordinary text, not phonemes or markup.")
        require(not re.search(
            r"\b(?:I|we) (?:heard you|can hear you|listened to your answer)\b"
            r"|\byour (?:pronunciation|fluency|reading) (?:score|accuracy)\b"
            r"|\byou (?:spoke|read|described) (?:it )?(?:fluently|independently|perfectly)\b"
            r"|\b(?:this|your answer|a correct choice) (?:proves|shows) (?:that )?you (?:can read|decoded|read independently)\b",
            value, re.I), "Description choices must not infer speech or independent reading.")

    def identifier(value):
        require(isinstance(value, str) and bool(re.fullmatch(r"[a-z][a-z0-9-]*", value)),
                "Description identities must be stable lowercase strings.")

    def grounded(value, anchors):
        require(all(anchor.casefold() in value.casefold() for anchor in anchors),
                "Description support lost its reviewed context or grammar meaning.")

    shape(data, {"id", "title", "objective", "model", "practice", "fresh", "conversation"})
    require(data["id"] == "describe-clearly" and data["title"] == "Describe it clearly",
            "Description lesson identity differs from the reviewed unit.")
    ordinary(data["objective"])
    grounded(data["objective"], ("details", "identify", "place", "more than one"))
    shape(data["model"], {"sentence", "narration"})
    require(data["model"]["sentence"] == MODEL, "Description model sentence changed.")
    catalog = {}

    def line(item, expected):
        shape(item, {"cue", "text"})
        require(isinstance(item["cue"], str) and item["cue"] == expected
                and bool(re.fullmatch(r"details:[a-z0-9-]+(?::[a-z0-9-]+)*", item["cue"])),
                "Description cue is missing, foreign or linked to the wrong task role.")
        ordinary(item["text"])
        require(len(re.findall(r"[A-Za-z]+", item["text"])) >= 3,
                "Description narration must be a sentence, not an isolated letter or sound.")
        require(item["cue"] not in catalog, "Description cue identities repeat.")
        catalog[item["cue"]] = item["text"]
        return item["text"]

    model = line(data["model"]["narration"], "details:model")
    grounded(model, ("A green cup and a blue cup sit on a tray.", MODEL,
                     "Blue tells which cup, and beside the jug tells where."))
    require(isinstance(data["fresh"], list) and len(data["fresh"]) == 2,
            "Description lesson needs exactly two different fresh tasks.")
    tasks = [data["practice"], *data["fresh"]]

    def paths_for_words(words, tiles):
        paths = [[]]
        for word in words:
            paths = [path + [tile["id"]] for path in paths for tile in tiles
                     if tile["text"] == word and tile["id"] not in path]
        return {tuple(path) for path in paths}

    for item, identity in zip(tasks, TASKS, strict=True):
        shape(item, {"id", "kind", "prompt", "tiles", "acceptedOrders", "hint", "explanation", "followUp"})
        require(item["id"] == identity, "Description task identity or order differs.")
        require(item["kind"] == KINDS[identity], "Description task kind differs from review.")
        tiles = item["tiles"]
        require(isinstance(tiles, list) and 10 <= len(tiles) <= 16,
                "Description tile inventory needs a complete sentence and unused choices.")
        ids = set()
        for tile in tiles:
            shape(tile, {"id", "text"})
            identifier(tile["id"]); text(tile["text"])
            require(bool(re.fullmatch(r"[A-Za-z]+|[.]", tile["text"])),
                    "Description tiles need individual ordinary words or a period.")
            require(tile["id"] not in ids, "Description tile identities repeat.")
            ids.add(tile["id"])
        words = TARGETS[identity].replace(".", " .").split()
        expected = paths_for_words(words, tiles)
        require(bool(expected), "Description target words are missing or misspelled.")
        orders = item["acceptedOrders"]
        require(isinstance(orders, list) and 1 <= len(orders) <= 2,
                "Description accepted orders are missing or duplicated.")
        actual = set()
        for order in orders:
            require(isinstance(order, list) and 3 <= len(order) <= len(ids)
                    and all(isinstance(key, str) for key in order),
                    "Description order must contain tile identity strings.")
            require(len(set(order)) == len(order) and set(order) <= ids,
                    "Description order repeats or references missing tiles.")
            require(tuple(order) not in actual, "Description accepted orders repeat.")
            actual.add(tuple(order))
        require(actual == expected,
                "Description solver differs from the reviewed sentence or omits equivalent word tiles.")
        target_counts = Counter(words)
        require(Counter(tile["text"] for tile in tiles) == target_counts + DISTRACTORS[identity],
                "Description word and distractor inventory differs from review.")
        prompt = line(item["prompt"], f"details:{identity}:prompt")
        hint = line(item["hint"], f"details:{identity}:hint")
        explanation = line(item["explanation"], f"details:{identity}:explanation")
        require(hint != explanation, "Description hint must differ from its answer explanation.")
        grounded(explanation, (TARGETS[identity], *EXPLANATIONS[identity]))
        grounded(prompt, CONTEXTS[identity])
        require(TARGETS[identity] not in prompt,
                "Description construction prompt must not print the complete target answer.")
        grounded(hint, HINTS[identity])
        follow = item["followUp"]
        shape(follow, {"prompt", "choices"})
        follow_prompt = line(follow["prompt"], f"details:{identity}:followup-prompt")
        require(follow_prompt == FOLLOW_QUESTIONS[identity],
                "Description follow-up question no longer asks its reviewed meaning.")
        choices = follow["choices"]
        require(isinstance(choices, list) and len(choices) == 2,
                "Description follow-up needs two reviewed answers.")
        choice_ids = set()
        for choice, (expected_text, correct) in zip(choices, FOLLOW_CHOICES[identity], strict=True):
            shape(choice, {"id", "text", "correct", "feedback"})
            identifier(choice["id"])
            require(choice["id"] not in choice_ids, "Description follow-up identities repeat.")
            choice_ids.add(choice["id"])
            require(choice["text"] == expected_text and type(choice["correct"]) is bool
                    and choice["correct"] is correct,
                    "Description follow-up answer meaning or key differs from review.")
            feedback = line(choice["feedback"], f"details:{identity}:followup-{'fit' if correct else 'retry'}")
            grounded(feedback, FOLLOW_SUPPORT[(identity, correct)])
    ending = line(data["conversation"], "details:conversation")
    grounded(ending, ("grown-up", "describe", "detail"))
    require(len(catalog) == 20, "Description lesson needs exactly twenty authored cue lines.")
    return catalog
