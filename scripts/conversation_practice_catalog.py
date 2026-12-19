"""Validate the original scripted conversation before ordinary-text synthesis."""
import re


ROLES = ("ask", "clarify", "explain")
SCENARIOS = ("library-book", "park-game", "poster-brush")
MODEL = {
    "ask": ("How could you ask to borrow a pencil?", "Could I borrow a pencil, please?"),
    "clarify": ("Which pencil would you like?", "The blue pencil, please."),
    "explain": ("Why do you need it?", "I need it because I am drawing the sky."),
}
# These human-reviewed target meanings are independent of the tile-order checker.
TARGETS = {
    ("library-book", "ask"): {"Could I borrow a book, please?"},
    ("library-book", "clarify"): {
        "The blue book, please.", "The book about oceans, please.",
        "The blue book about oceans, please.",
    },
    ("library-book", "explain"): {"I would like it because I want to learn about sea animals."},
    ("park-game", "ask"): {"May I join the game, please?"},
    ("park-game", "clarify"): {
        "The ball game by the big tree.", "The game with the red ball.",
        "The game by the big tree.", "The ball game with the red ball.",
        "The ball game by the big tree with the red ball.",
        "The ball game with the red ball by the big tree.",
        "The game by the big tree with the red ball.",
        "The game with the red ball by the big tree.",
    },
    ("park-game", "explain"): {"I would like to join because I enjoy playing with friends."},
    ("poster-brush", "ask"): {"Could I borrow a paintbrush, please?"},
    ("poster-brush", "clarify"): {
        "The large brush, please.", "The brush by the paint tray, please.",
        "The large brush by the paint tray, please.",
    },
    ("poster-brush", "explain"): {"I need it because I am painting a poster."},
}
CONTEXTS = {
    "library-book": "At the library, you would like to borrow the blue book about oceans. You want to learn about sea animals.",
    "park-game": "Your friends are playing a ball game by the big tree. They are using a red ball. You would like to join because you enjoy playing with friends.",
    "poster-brush": "You are painting a poster. You need the large paintbrush by the paint tray to cover a wide part of the poster.",
}
PROMPTS = {
    ("library-book", "ask"): "What could you ask to borrow a book here? Build a request with Could I and please.",
    ("library-book", "clarify"): "Which book would you like? Describe the book in this scene by its color, what it is about, or both.",
    ("library-book", "explain"): "Why would you like that book? Use because and the reason from this scene.",
    ("park-game", "ask"): "What could you ask to join this game? Make a request with May I and please.",
    ("park-game", "clarify"): "Which game do you mean? Identify it by its place, the ball it uses, or both.",
    ("park-game", "explain"): "Why would you like to join? Use because to connect your request with the reason in this scene.",
    ("poster-brush", "ask"): "What could you ask to borrow the tool you need? Build a request for a paintbrush with Could I and please.",
    ("poster-brush", "clarify"): "Which brush would you like? Name its size, where it is in this scene, or both.",
    ("poster-brush", "explain"): "Why do you need that brush? Use because to connect needing it with what you are making.",
}


def conversation_practice_catalog(data):
    def require(condition, message):
        if not condition:
            raise ValueError(message)

    def shape(item, fields):
        require(isinstance(item, dict) and set(item) == fields,
                "Conversation record fields differ from the authored contract.")

    def text(value):
        require(isinstance(value, str) and bool(value.strip()),
                "Conversation text must be nonempty text.")

    def ordinary(value):
        text(value)
        require(not re.search(r"[/<>]|[\u0250-\u02ffæ]", value),
                "Conversation synthesis requires ordinary text, not markup or phonemes.")
        require(not re.search(r"\bI (?:heard you|can hear you|listened to your answer)\b|\byour (?:pronunciation|fluency) score\b", value, re.I),
                "Scripted conversation must not claim to have heard or scored speech.")

    shape(data, {"id", "title", "objective", "intro", "model", "guided", "fresh", "ending", "coachText"})
    require(data["id"] == "ask-clarify-explain", "Conversation unit identity differs.")
    require(data["title"] == "Ask, clarify and explain", "Conversation title differs.")
    for field in ("objective", "coachText"):
        text(data[field])
    result = {}

    def line(item, expected):
        shape(item, {"cue", "text"})
        require(isinstance(item["cue"], str) and item["cue"] == expected
                and bool(re.fullmatch(r"talk:[a-z0-9-]+(?::[a-z0-9-]+)*", item["cue"])),
                "Conversation cue is missing or linked to a different turn.")
        ordinary(item["text"])
        require(item["cue"] not in result, "Conversation cue identities must be unique.")
        result[item["cue"]] = item["text"]

    line(data["intro"], "talk:intro")
    line(data["ending"], "talk:ending")
    model = data["model"]
    shape(model, {"context", "turns"})
    ordinary(model["context"])
    require(isinstance(model["turns"], list) and len(model["turns"]) == 3,
            "Conversation model needs three short turns.")
    model_responses = set()
    for turn, role in zip(model["turns"], ROLES, strict=True):
        shape(turn, {"id", "role", "prompt", "response"})
        require(turn["id"] == "model-pencil-" + role and turn["role"] == role,
                "Conversation model turn identity or order differs.")
        line(turn["prompt"], f"talk:model:{role}:prompt")
        line(turn["response"], f"talk:model:{role}:response")
        require((turn["prompt"]["text"], turn["response"]["text"]) == MODEL[role],
                "Conversation model no longer demonstrates the reviewed request, detail or reason.")
        model_responses.add(turn["response"]["text"])

    fresh = data["fresh"]
    require(isinstance(fresh, list) and len(fresh) == 2,
            "Conversation needs exactly two authored fresh scenes.")
    task_ids = set()
    targets_by_scenario = []
    for scenario, identity in zip([data["guided"], *fresh], SCENARIOS, strict=True):
        shape(scenario, {"id", "context", "turns"})
        require(scenario["id"] == identity, "Conversation scenario identity or order differs.")
        line(scenario["context"], f"talk:{identity}:context")
        require(scenario["context"]["text"] == CONTEXTS[identity],
                "Conversation scene changed; review its object, identifying detail and reason.")
        require(isinstance(scenario["turns"], list) and len(scenario["turns"]) == 3,
                "Conversation scenes need request, detail and reason turns.")
        targets = set()
        for turn, role in zip(scenario["turns"], ROLES, strict=True):
            shape(turn, {"id", "role", "prompt", "tiles", "acceptedOrders", "hint", "explanation"})
            require(turn["id"] == identity + "-" + role and turn["role"] == role,
                    "Conversation task identity or role order differs.")
            require(turn["id"] not in task_ids, "Conversation task identities must be distinct.")
            task_ids.add(turn["id"])
            for field in ("prompt", "hint", "explanation"):
                line(turn[field], f"talk:{identity}:{role}:{field}")
            require(turn["prompt"]["text"] == PROMPTS[(identity, role)],
                    "Conversation prompt differs from the reviewed intent for this turn.")
            tiles = turn["tiles"]
            require(isinstance(tiles, list) and 3 <= len(tiles) <= 9,
                    "Conversation needs three to nine phrase tiles.")
            tile_map = {}
            visible = set()
            for tile in tiles:
                shape(tile, {"id", "text"})
                text(tile["id"])
                require(bool(re.fullmatch(r"[a-z0-9][a-z0-9-]*", tile["id"])),
                        "Conversation tile identity must be a simple slug.")
                text(tile["text"])
                require(tile["id"] not in tile_map and tile["text"] not in visible,
                        "Conversation tile identities and visible phrases must be distinct.")
                tile_map[tile["id"]] = tile["text"]
                visible.add(tile["text"])
            require("extra" in tile_map, "Conversation task needs its authored unused phrase.")
            orders = turn["acceptedOrders"]
            require(isinstance(orders, list) and 1 <= len(orders) <= 8,
                    "Conversation tasks need a bounded accepted response list.")
            seen_orders = set()
            sentences = set()
            for order in orders:
                require(isinstance(order, list) and 2 <= len(order) <= len(tiles),
                        "Conversation response must be a nonempty phrase order.")
                require(all(isinstance(part, str) and part in tile_map for part in order),
                        "Conversation response contains an unknown or malformed tile.")
                require(len(order) == len(set(order)), "Conversation response cannot repeat a tile.")
                require("extra" not in order, "Conversation accepted response cannot include the unused phrase.")
                require(tuple(order) not in seen_orders, "Conversation accepted orders must be distinct.")
                seen_orders.add(tuple(order))
                sentence = re.sub(r"\s+([.?!,])", r"\1", " ".join(tile_map[part] for part in order))
                sentences.add(sentence)
                if role == "explain":
                    require(" because " in sentence.lower(), "Conversation reason must connect an idea with because.")
            # The semantic targets below are reviewed separately from the tile checker.
            _review_targets(identity, role, sentences, require)
            targets.update(sentences)
        targets_by_scenario.append(targets)
    for targets in targets_by_scenario[1:]:
        require(not targets.intersection(model_responses | targets_by_scenario[0]),
                "A fresh conversation response duplicates its model or guided answer.")
    require(not targets_by_scenario[1].intersection(targets_by_scenario[2]),
            "Fresh conversation scenes must use different reviewed responses.")
    require(len(result) == 38, "Conversation must provide exactly thirty-eight unique ordinary-text cues.")
    return result.copy()


def _review_targets(identity, role, sentences, require):
    """Reject missing useful details, unrelated reasons and unintended extra phrases."""
    require(sentences == TARGETS[(identity, role)],
            "Conversation accepted responses differ from the scene's reviewed request, detail or reason.")
