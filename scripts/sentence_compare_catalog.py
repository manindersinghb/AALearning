"""Validate the reviewed comparison unit before ordinary-text narration.

Targets, support, changed goals and follow-up meanings are reviewed independently
of JSON tile orders. Matching a source's own solver cannot establish its meaning.
Exact reviewed support also rejects appended contradictions that retain anchors.
"""
from collections import Counter
import re


MODEL = "Leo picks the longer ribbon because it reaches around the box."
OBJECTIVE = "Compare two choices, give a reason that fits the goal, and match words for one bag or more than one."
TASKS = ("larger-bag", "shorter-box", "lighter-bags")
TARGETS = {
    "larger-bag": "Nia picks the larger bag because it closes.",
    "shorter-box": "Ava puts the shorter box under the shelf.",
    "lighter-bags": "These lighter bags are easier to carry.",
}
KINDS = {"larger-bag": "expand", "shorter-box": "expand", "lighter-bags": "repair"}
DISTRACTORS = {
    "larger-bag": Counter({"smaller": 1, "close": 1}),
    "shorter-box": Counter({"taller": 1, "over": 1}),
    "lighter-bags": Counter({"heavier": 1, "is": 1}),
}
FOLLOW_CHOICES = {
    "larger-bag": (("stated-reason", "It closes with the book inside.", True),
                   ("unsupported-reason", "It keeps the book dry.", False)),
    "shorter-box": (("old-answer", "The shorter box, because it was the answer before.", False),
                    ("new-goal", "The taller box, because it holds more.", True)),
    "lighter-bags": (("singular-match", "This lighter bag is easier to carry.", True),
                     ("plural-verb", "This lighter bag are easier to carry.", False)),
}

# These authored lines are an independent review contract, not read from the
# source being validated. Meaning edits require an explicit review here too.
REVIEWED_LINES = {
    "compare:model": (
        "The red ribbon reaches around the box. The blue ribbon stops halfway. "
        "The red ribbon is longer. Leo picks the longer ribbon because it reaches around the box. "
        "Longer compares lengths, and because gives his reason."
    ),
    "compare:larger-bag:prompt": (
        "Nia is packing a book. The small bag cannot close with the book inside, but the large bag can. "
        "Build a sentence saying which bag Nia picks and why. Begin Nia picks."
    ),
    "compare:larger-bag:hint": (
        "Begin Nia picks the larger bag. Add because it closes to give her reason. "
        "Closes matches one bag. Leave smaller and close out, and finish with a period."
    ),
    "compare:larger-bag:explanation": (
        "Nia picks the larger bag because it closes. Larger compares the two bags. "
        "It refers to the larger bag. "
        "Because joins her choice to the stated reason: this bag can close with the book inside."
    ),
    "compare:larger-bag:followup-prompt": (
        "Why does Nia pick the larger bag for this book? Which reason does the scene give?"
    ),
    "compare:larger-bag:followup-fit": (
        "It closes with the book inside. That is the reason the scene gives. "
        "We know the larger bag can close; nothing here tells us whether it keeps a book dry."
    ),
    "compare:larger-bag:followup-retry": (
        "The scene does not say whether the bag keeps a book dry. "
        "Look for the answer using the stated reason about closing with the book inside."
    ),
    "compare:shorter-box:prompt": (
        "Ava needs a box under the shelf. The taller box cannot fit there, but the shorter box can. "
        "She puts the box that fits there. Build a sentence naming Ava, her choice and its place."
    ),
    "compare:shorter-box:hint": (
        "Begin Ava puts the shorter box. Add under the shelf to name the place, then a period. "
        "Use both the tiles. Leave taller and over out for this goal."
    ),
    "compare:shorter-box:explanation": (
        "Ava puts the shorter box under the shelf. Shorter compares the boxes' heights. "
        "Under names the place Ava needs. The taller box cannot fit there, so shorter matches this goal."
    ),
    "compare:shorter-box:followup-prompt": (
        "Now Ava needs more space inside a box. "
        "The taller box holds more than the shorter box. "
        "Which choice fits this new goal?"
    ),
    "compare:shorter-box:followup-retry": (
        "The shorter box fit under the shelf for the first goal. Now you need more space inside. "
        "Look at which box the new scene says holds more."
    ),
    "compare:shorter-box:followup-fit": (
        "The taller box holds more, so it fits the new goal. The shorter box fit the space under the shelf. "
        "A different goal can change which detail helps you choose."
    ),
    "compare:lighter-bags:prompt": (
        "Two blue bags and two gray bags hold the same supplies. "
        "The blue pair feels lighter than the gray pair to Jo. Jo finds the blue pair easier to carry. "
        "Describe the blue bags, beginning These."
    ),
    "compare:lighter-bags:hint": (
        "Begin These lighter bags. These and bags name more than one, so choose are. "
        "Finish easier to carry and a period. Heavier does not match how the blue pair feels to Jo."
    ),
    "compare:lighter-bags:explanation": (
        "These lighter bags are easier to carry. "
        "Lighter compares how the two pairs feel to Jo with the same supplies. "
        "Are matches these bags, which means more than one."
    ),
    "compare:lighter-bags:followup-prompt": (
        "Now Jo compares one blue bag with one gray bag. "
        "Jo finds the blue bag lighter and easier to carry. Which sentence matches that one blue bag?"
    ),
    "compare:lighter-bags:followup-fit": (
        "This lighter bag is easier to carry. For one bag, use this, bag and is together. "
        "These, bags and are matched the pair in your first sentence."
    ),
    "compare:lighter-bags:followup-retry": (
        "This bag means one, but are matched more than one in your first sentence. "
        "Look for the sentence that uses is with this one bag."
    ),
    "compare:conversation": (
        "With your grown-up, compare two empty boxes without lifting them. "
        "Choose one for a pretend task and say why. Change the goal, then take turns explaining a new choice."
    ),
}


def sentence_compare_catalog(data) -> dict:
    def require(condition, message):
        if not condition:
            raise ValueError(message)

    def shape(item, fields):
        require(isinstance(item, dict) and set(item) == fields,
                "Comparison record fields differ from the reviewed contract.")

    def text(value):
        require(isinstance(value, str) and bool(value.strip()) and value == value.strip(),
                "Comparison text must be nonempty trimmed text.")

    def ordinary(value):
        text(value)
        require(not re.search(r"[/<>\[\]]|[\u0250-\u02ffæ]", value),
                "Comparison narration requires ordinary text, not phonemes or markup.")
        require(not re.search(
            r"\b(?:I|we) (?:heard you|can hear you|listened to your answer)\b"
            r"|\byour (?:pronunciation|fluency|reading) (?:score|accuracy)\b"
            r"|\byou (?:spoke|read|described) (?:it )?(?:fluently|independently|perfectly)\b"
            r"|\b(?:this|your answer|a correct choice) (?:proves|shows) (?:that )?you (?:can read|decoded|read independently)\b",
            value, re.I), "Comparison choices must not infer speech or independent reading.")

    def identifier(value):
        require(isinstance(value, str) and bool(re.fullmatch(r"[a-z][a-z0-9-]*", value)),
                "Comparison identities must be stable lowercase strings.")

    shape(data, {"id", "title", "objective", "model", "practice", "fresh", "conversation"})
    require(data["id"] == "compare-and-choose" and data["title"] == "Compare and choose",
            "Comparison lesson identity differs from the reviewed unit.")
    ordinary(data["objective"])
    require(data["objective"] == OBJECTIVE, "Comparison objective differs from the reviewed meaning.")
    shape(data["model"], {"sentence", "narration"})
    require(data["model"]["sentence"] == MODEL, "Comparison model sentence changed.")
    catalog = {}

    def line(item, expected):
        shape(item, {"cue", "text"})
        require(isinstance(item["cue"], str) and item["cue"] == expected
                and bool(re.fullmatch(r"compare:[a-z0-9-]+(?::[a-z0-9-]+)*", item["cue"])),
                "Comparison cue is missing, foreign or linked to the wrong task role.")
        ordinary(item["text"])
        require(len(re.findall(r"[A-Za-z]+", item["text"])) >= 3,
                "Comparison narration must be a sentence, not an isolated letter or sound.")
        require(item["text"] == REVIEWED_LINES[expected],
                "Comparison narration differs from its independently reviewed context or grammar.")
        require(item["cue"] not in catalog, "Comparison cue identities repeat.")
        catalog[item["cue"]] = item["text"]
        return item["text"]

    line(data["model"]["narration"], "compare:model")
    require(isinstance(data["fresh"], list) and len(data["fresh"]) == 2,
            "Comparison lesson needs exactly two different fresh tasks.")
    tasks = [data["practice"], *data["fresh"]]

    def paths_for_words(words, tiles):
        paths = [[]]
        for word in words:
            paths = [path + [tile["id"]] for path in paths for tile in tiles
                     if tile["text"] == word and tile["id"] not in path]
        return {tuple(path) for path in paths}

    for item, identity in zip(tasks, TASKS, strict=True):
        shape(item, {"id", "kind", "prompt", "tiles", "acceptedOrders", "hint", "explanation", "followUp"})
        require(item["id"] == identity, "Comparison task identity or order differs.")
        require(item["kind"] == KINDS[identity], "Comparison task kind differs from review.")
        tiles = item["tiles"]
        require(isinstance(tiles, list) and 10 <= len(tiles) <= 16,
                "Comparison tile inventory needs a complete sentence and unused choices.")
        ids = set()
        for tile in tiles:
            shape(tile, {"id", "text"})
            identifier(tile["id"])
            text(tile["text"])
            require(bool(re.fullmatch(r"[A-Za-z]+|[.]", tile["text"])),
                    "Comparison tiles need individual ordinary words or a period.")
            require(tile["id"] not in ids, "Comparison tile identities repeat.")
            ids.add(tile["id"])
        words = TARGETS[identity].replace(".", " .").split()
        require(Counter(tile["text"] for tile in tiles) == Counter(words) + DISTRACTORS[identity],
                "Comparison word and distractor inventory differs from review.")
        expected = paths_for_words(words, tiles)
        require(bool(expected), "Comparison target words are missing or misspelled.")
        orders = item["acceptedOrders"]
        require(isinstance(orders, list) and 1 <= len(orders) <= 2,
                "Comparison accepted orders are missing or duplicated.")
        actual = set()
        for order in orders:
            require(isinstance(order, list) and 3 <= len(order) <= len(ids)
                    and all(isinstance(key, str) for key in order),
                    "Comparison order must contain tile identity strings.")
            require(len(set(order)) == len(order) and set(order) <= ids,
                    "Comparison order repeats or references missing tiles.")
            require(tuple(order) not in actual, "Comparison accepted orders repeat.")
            actual.add(tuple(order))
        require(actual == expected,
                "Comparison solver differs from the reviewed sentence or omits equivalent word tiles.")
        prompt = line(item["prompt"], f"compare:{identity}:prompt")
        hint = line(item["hint"], f"compare:{identity}:hint")
        explanation = line(item["explanation"], f"compare:{identity}:explanation")
        require(hint != explanation, "Comparison hint must differ from its answer explanation.")
        require(TARGETS[identity] not in prompt,
                "Comparison construction prompt must not print the complete target answer.")
        follow = item["followUp"]
        shape(follow, {"prompt", "choices"})
        line(follow["prompt"], f"compare:{identity}:followup-prompt")
        choices = follow["choices"]
        require(isinstance(choices, list) and len(choices) == 2,
                "Comparison follow-up needs two reviewed answers.")
        choice_ids = set()
        for choice, (choice_id, expected_text, correct) in zip(choices, FOLLOW_CHOICES[identity], strict=True):
            shape(choice, {"id", "text", "correct", "feedback"})
            identifier(choice["id"])
            require(choice["id"] == choice_id and choice["id"] not in choice_ids,
                    "Comparison follow-up identities repeat or differ from review.")
            choice_ids.add(choice["id"])
            require(choice["text"] == expected_text and type(choice["correct"]) is bool
                    and choice["correct"] is correct,
                    "Comparison follow-up answer meaning or boolean key differs from review.")
            line(choice["feedback"], f"compare:{identity}:followup-{'fit' if correct else 'retry'}")
    line(data["conversation"], "compare:conversation")
    require(len(catalog) == 20 and set(catalog) == set(REVIEWED_LINES),
            "Comparison lesson needs exactly twenty bound authored cue lines.")
    return catalog
