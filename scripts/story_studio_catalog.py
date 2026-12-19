"""Guard the reviewed story-expression unit before ordinary-text narration."""
import re


ROLES = ("retell", "explain", "transfer")
SCENARIOS = ("rolling-crayons", "thirsty-plant", "scattered-blocks")
# These reviewed meanings are independent of the tile-order solver. Changing a
# story's problem, clue or new constraint requires an explicit content review.
MODEL_STORY = "Rain blew through an open window beside Ava's drawing. Ava closed the window and moved the drawing to a dry table. The drawing stayed dry."
MODEL = {
    "retell": ("How could we tell the three events in order? Start with the problem, then tell the action and what happened afterward.", "Rain blew in beside Ava's drawing. Ava closed the window and moved the drawing. The drawing stayed dry."),
    "explain": ("Why did Ava move the drawing? Which detail gives us a reason?", "Ava moved the drawing because rain was blowing through the window. The rain is a clue to her reason."),
    "transfer": ("Imagine Noah drawing outside when rain starts. There is no window to close, but a roofed porch is nearby. What could Noah do, and why?", "Noah could move under the porch roof because the roof blocks the rain. The place changed, so Noah needs a different action."),
}
STORIES = {
    "rolling-crayons": "Round crayons rolled off Maya's flat tray. Maya put the crayons in a box on the table. The sides of the box kept them from rolling away.",
    "thirsty-plant": "The soil around the roots of Iris's small plant was dry. Iris poured a little water onto the soil. The water soaked into the soil around the roots.",
    "scattered-blocks": "Loose blocks fell from Ben's arms. Ben carried the blocks in a wide box. The box held the blocks together on the way to the play mat.",
}
TRANSFERS = {
    "rolling-crayons": "Leo needs to carry crayons to another room, but no box is available. A cloth pouch that closes and a basket with tall sides are nearby. The crayons need to stay inside while Leo carries them.",
    "thirsty-plant": "Sam's plant pot sits beneath a dripping tap, and its soil is already wet. Sam has space to move the small pot away from the drip or room to catch the drip in a bowl. The wet soil does not need more water now.",
    "scattered-blocks": "Jo has built a delicate tower on a table and wants a tower on the play mat. Putting this tower into Ben's box would knock it apart. A grown-up can help move it on a flat board, or Jo can use spare blocks to build another tower on the mat.",
}
PROMPTS = {
    ("rolling-crayons", "retell"): "Choose three event cards in story order. Begin with what went wrong, then show what Maya did and the result. Leave out the unrelated event.",
    ("rolling-crayons", "explain"): "Why did Maya use a box? Build a because sentence using the clue about its sides.",
    ("rolling-crayons", "transfer"): "Leo has no box. Choose an available way to carry the crayons, then add a because reason that matches that choice. Either of two ideas can fit.",
    ("thirsty-plant", "retell"): "Put three event cards in the order of Iris's story. Show the dry soil, what Iris did and where the water went. Leave out the unrelated event.",
    ("thirsty-plant", "explain"): "Why did Iris water the soil? Use because and the detail that explains this action.",
    ("thirsty-plant", "transfer"): "Sam's soil is already wet. Choose an action that keeps extra water out, then give the matching because reason. Think about what changed from Iris's story.",
    ("scattered-blocks", "retell"): "Choose three event cards in the order of Ben's story. Show the problem, the action and how the blocks reached the mat. Leave out the unrelated event.",
    ("scattered-blocks", "explain"): "Why did Ben carry the blocks in a box? Connect the action to the earlier problem with because.",
    ("scattered-blocks", "transfer"): "Jo has a finished tower, not loose blocks. Choose a plan for having a tower on the mat, then add a matching because reason. Two plans can fit the changed situation.",
}
TARGETS = {
    ("rolling-crayons", "retell"): {STORIES["rolling-crayons"]},
    ("rolling-crayons", "explain"): {"Maya used the box because its sides kept the crayons from rolling away."},
    ("rolling-crayons", "transfer"): {
        "Leo could use the pouch because a closed pouch keeps the crayons inside.",
        "Leo could use the basket because its tall sides keep the crayons from falling out.",
    },
    ("thirsty-plant", "retell"): {STORIES["thirsty-plant"]},
    ("thirsty-plant", "explain"): {"Iris watered the soil because it was dry around the roots."},
    ("thirsty-plant", "transfer"): {
        "Sam could move the pot away because moving it stops the drip from reaching its wet soil.",
        "Sam could catch the drip in a bowl because the bowl keeps extra water out of the pot.",
    },
    ("scattered-blocks", "retell"): {STORIES["scattered-blocks"]},
    ("scattered-blocks", "explain"): {"Ben carried the blocks in a box because loose blocks had fallen from his arms."},
    ("scattered-blocks", "transfer"): {
        "Jo could ask a grown-up to move the tower on a board because the board supports the tower from below.",
        "Jo could build another tower on the mat because it would not need to be moved.",
    },
}


def story_studio_catalog(data):
    def require(condition, message):
        if not condition:
            raise ValueError(message)

    def shape(item, fields):
        require(isinstance(item, dict) and set(item) == fields,
                "Story-expression fields differ from the reviewed contract.")

    def text(value):
        require(isinstance(value, str) and bool(value.strip()),
                "Story-expression text must be nonempty text.")

    def ordinary(value):
        text(value)
        require(not re.search(r"[/<>]|[\u0250-\u02ffæ]", value),
                "Story-expression narration needs ordinary text, not markup or phonemes.")
        require(not re.search(r"\b(?:I|we) (?:heard you|can hear you|listened to your answer)\b|\byour (?:pronunciation|fluency|reading) (?:score|accuracy)\b|\byou (?:spoke|read|retold) (?:it )?(?:fluently|independently|perfectly)\b", value, re.I),
                "Written story choices must not claim to hear or score speech.")

    shape(data, {"id", "title", "objective", "intro", "ending", "adultSupport", "model", "guided", "fresh"})
    require(data["id"] == "retell-explain-transfer", "Story-expression unit identity differs.")
    require(data["title"] == "Tell, explain and imagine", "Story-expression title differs.")
    ordinary(data["objective"])
    ordinary(data["adultSupport"])
    result = {}

    def line(item, expected):
        shape(item, {"cue", "text"})
        require(isinstance(item["cue"], str) and item["cue"] == expected
                and bool(re.fullmatch(r"storylab:[a-z0-9-]+(?::[a-z0-9-]+)*", item["cue"])),
                "Story-expression cue is foreign or linked to a different turn.")
        ordinary(item["text"])
        require(item["cue"] not in result, "Story-expression cue identities must be unique.")
        result[item["cue"]] = item["text"]

    line(data["intro"], "storylab:intro")
    line(data["ending"], "storylab:ending")
    model = data["model"]
    shape(model, {"id", "title", "story", "turns"})
    require(model["id"] == "rainy-drawing", "Story model identity differs.")
    ordinary(model["title"])
    line(model["story"], "storylab:model:story")
    require(model["story"]["text"] == MODEL_STORY,
            "Story model meaning changed; review its sequence and cause.")
    require(isinstance(model["turns"], list) and len(model["turns"]) == 3,
            "Story model needs three short expression turns.")
    model_responses = set()
    for turn, role in zip(model["turns"], ROLES, strict=True):
        shape(turn, {"id", "role", "prompt", "response"})
        require(turn["id"] == "model-rainy-drawing-" + role and turn["role"] == role,
                "Story model turn identity or role order differs.")
        line(turn["prompt"], f"storylab:model:{role}:prompt")
        line(turn["response"], f"storylab:model:{role}:response")
        require((turn["prompt"]["text"], turn["response"]["text"]) == MODEL[role],
                "Story model no longer demonstrates the reviewed sequence, reason or changed situation.")
        model_responses.add(turn["response"]["text"])

    fresh = data["fresh"]
    require(isinstance(fresh, list) and len(fresh) == 2,
            "Story-expression practice needs exactly two authored fresh scenes.")
    task_ids = set()
    target_sets = []
    for scenario, identity in zip([data["guided"], *fresh], SCENARIOS, strict=True):
        shape(scenario, {"id", "title", "story", "transfer", "turns"})
        require(scenario["id"] == identity, "Story-expression scene identity or order differs.")
        ordinary(scenario["title"])
        line(scenario["story"], f"storylab:{identity}:story")
        line(scenario["transfer"], f"storylab:{identity}:transfer")
        require(scenario["story"]["text"] == STORIES[identity],
                "Story-expression scene changed; review its events and causal clue.")
        require(scenario["transfer"]["text"] == TRANSFERS[identity],
                "Story-expression new situation changed; review its changed constraint and solutions.")
        require(scenario["story"]["text"] != scenario["transfer"]["text"],
                "Transfer must present a changed situation rather than repeat the story.")
        require(isinstance(scenario["turns"], list) and len(scenario["turns"]) == 3,
                "Story-expression scenes need retelling, explanation and changed-situation turns.")
        targets = set()
        for turn, role in zip(scenario["turns"], ROLES, strict=True):
            shape(turn, {"id", "role", "prompt", "tiles", "acceptedOrders", "hint", "explanation"})
            require(turn["id"] == identity + "-" + role and turn["role"] == role,
                    "Story-expression task identity or role order differs.")
            require(turn["id"] not in task_ids, "Story-expression task identities must be unique.")
            task_ids.add(turn["id"])
            for field in ("prompt", "hint", "explanation"):
                line(turn[field], f"storylab:{identity}:{role}:{field}")
            require(turn["prompt"]["text"] == PROMPTS[(identity, role)],
                    "Story-expression question differs from the reviewed task demand.")
            tiles = turn["tiles"]
            require(isinstance(tiles, list) and 3 <= len(tiles) <= 10,
                    "Story-expression turns need three to ten phrase cards.")
            tile_map, visible = {}, set()
            for tile in tiles:
                shape(tile, {"id", "text"})
                text(tile["id"])
                require(bool(re.fullmatch(r"[a-z0-9][a-z0-9-]*", tile["id"])),
                        "Story-expression card identity must be a simple slug.")
                ordinary(tile["text"])
                require(tile["id"] not in tile_map and tile["text"] not in visible,
                        "Story-expression card identities and visible phrases must be distinct.")
                tile_map[tile["id"]] = tile["text"]
                visible.add(tile["text"])
            require("extra" in tile_map, "Story-expression task needs its unused phrase.")
            orders = turn["acceptedOrders"]
            require(isinstance(orders, list) and 1 <= len(orders) <= 4,
                    "Story-expression turns need a bounded accepted response list.")
            require(role != "transfer" or len(orders) >= 2,
                    "Changed-situation practice needs at least two reviewed coherent solutions.")
            require(role != "retell" or (len(tiles) == 4 and len(orders) == 1),
                    "Retelling needs three whole event sentences and one unrelated extra.")
            seen_orders, sentences = set(), set()
            for order in orders:
                require(isinstance(order, list) and 2 <= len(order) <= len(tiles),
                        "Story-expression reply must be a nonempty phrase order.")
                require(all(isinstance(part, str) and part in tile_map for part in order),
                        "Story-expression reply contains an unknown or malformed card.")
                require(len(order) == len(set(order)), "Story-expression reply cannot repeat a card.")
                require("extra" not in order, "Story-expression reply cannot include the unrelated phrase.")
                require(tuple(order) not in seen_orders, "Story-expression reply orders must be distinct.")
                seen_orders.add(tuple(order))
                sentence = re.sub(r"\s+([.?!,])", r"\1", " ".join(tile_map[part] for part in order))
                sentences.add(sentence)
                if role == "retell":
                    require(len(order) == 3 and all(tile_map[part].endswith(".") for part in order),
                            "Retelling cards must contain three complete ordered event sentences.")
                    require(sentence == scenario["story"]["text"],
                            "Retelling must preserve the story's actual event order.")
                else:
                    require(sentence.lower().count(" because ") == 1,
                            "Explanation and transfer must connect one idea with its reason using because.")
            require(sentences == TARGETS[(identity, role)],
                    "Story-expression accepted replies differ from the reviewed events, causal reason or matched solution.")
            if role == "transfer":
                parts = [sentence.lower().split(" because ") for sentence in sentences]
                require(len({part[0] for part in parts}) >= 2 and len({part[1] for part in parts}) >= 2,
                        "Changed-situation practice needs distinct actions with their own fitting reasons.")
            targets.update(sentences)
        target_sets.append(targets)
    require(len(set(STORIES.values()) | {MODEL_STORY}) == 4,
            "Model, guided and fresh stories need distinct reviewed situations.")
    require(len(set(TRANSFERS.values())) == 3,
            "Changed situations must be distinct across the three authored scenes.")
    for targets in target_sets[1:]:
        require(not targets.intersection(model_responses | target_sets[0]),
                "A fresh story reply duplicates its model or guided reply.")
    require(not target_sets[1].intersection(target_sets[2]),
            "Fresh story replies must differ from one another.")
    require(len(result) == 42, "Story-expression unit needs exactly forty-two ordinary-text cues.")
    return result.copy()
