"""Review the check -> plan -> repair unit before ordinary-text synthesis.

Scenario facts and eight useful replies per scene are independent of the source
solver. Reviewed support is bound to its exact role so appended contradictions
cannot pass by retaining a few true words. No runtime or synthesis is loaded.
"""
import re


ROLES = ("check", "plan", "repair")
SCENARIOS = ("green-box", "small-folder", "striped-tray")
# These truths come from the reviewed meaning contract, never acceptedOrders.
TRUTHS = {
    "green-box": ("box", "green box", "yellow box",
                  "put the card in the green box.", "put the box on the mat."),
    "small-folder": ("folder", "small folder", "large folder",
                     "put the picture in the small folder.", "put the folder beside the book."),
    "striped-tray": ("tray", "striped tray", "plain tray",
                    "put the paper star on the striped tray.", "put the tray beside the picture."),
}
MODEL_RESPONSES = {
    "check": "Which envelope do you mean?",
    "plan": ("First, I will put the paper heart in the blue envelope. "
             "Then I will put the envelope beside the card."),
    "repair": "I meant the blue envelope, not the red one.",
}

# Frozen after independent content review. These records are deliberately not
# read from the source being checked; meaning edits need a fresh review here.
OBJECTIVE = ("Ask for a missing detail, tell a two-step plan in the requested order "
             "and clear up a mix-up about your message.")
COACH_TEXT = (
    "Grown-up support: this is adult-supported oral-language and sentence practice, not a controlled decoding text or a speech test. "
    "Read the scene and phrase cards together when useful. Pretend with paper or pictures; no real climbing, shelf-reaching, tool or vehicle handling is needed. "
    "You can act both roles and invite the child's own words. Do not ask a child to obey an unclear or unsafe direction; they can ask to stop or get help. "
    "The first turn leaves an identifying detail unknown. Which asks for that missing detail; a request to repeat can help unclear hearing but may not supply the missing information. "
    "Do you mean offers two possibilities without choosing for the other person. The second turn supplies the grown-up's answer before the child tells the plan. "
    "First and Then mark the requested order, not the only grammatical English. I will and I'll both fit, in either combination. "
    "A reversed plan can be grammatical while changing this scene's requested sequence. The last turn repairs your own message after a partner's mix-up; repair does not mean a bad child or a compulsory apology. "
    "I mean and I meant can both clear up this message. Name the intended item, then use not to distinguish the other item. Please is optional, not a test of kindness. "
    "The guide's replies are authored examples, not recordings of the child. Written phrase-card checks do not establish that the child spoke, understood independently or used fluent English. "
    "There is no speech recognition or pronunciation score. A grown-up can listen to voluntary spoken practice, and touch practice remains available. "
    "General American references offer one model; respect home-accent and dialect differences. Keep help available and compare meaning without ranking children."
)
MODEL_CONTEXT = (
    "Pretend you and your grown-up are playing with paper pieces. There are red and blue envelopes, a paper heart and a picture card. "
    "Your grown-up says, 'Put the paper heart in an envelope. Then put the envelope beside the card.' The envelope has not been named yet."
)
REVIEWED_LINES = {
    "talk2:intro": (
        "Let's play a pretend paper game. Ask a useful question, tell the plan and clear up a mix-up. "
        "Build a reply, then try your own words with your grown-up. The buttons check your written choice."
    ),
    "talk2:ending": (
        "Try a new pretend paper game with your grown-up. Ask for a missing detail, tell a two-step plan and clear up a mix-up. "
        "Your grown-up can listen to your own words, or you can keep using the cards."
    ),
    "talk2:model:check:prompt": "Your grown-up has not said which envelope to use. What useful question could you ask?",
    "talk2:model:check:response": "Which envelope do you mean?",
    "talk2:model:plan:prompt": "Your grown-up answers, 'Use the blue envelope.' Tell both steps in the requested order.",
    "talk2:model:plan:response": (
        "First, I will put the paper heart in the blue envelope. Then I will put the envelope beside the card."
    ),
    "talk2:model:repair:prompt": (
        "Your partner thinks you meant the red envelope. You mean the blue envelope. How could you clear up that mix-up?"
    ),
    "talk2:model:repair:response": "I meant the blue envelope, not the red one.",
    "talk2:green-box:context": (
        "Pretend you are sorting paper pieces with your grown-up. There are green and yellow boxes, a card and a mat. "
        "Your grown-up says, 'Put the card in a box. Then put the box on the mat.' The box has not been named yet."
    ),
    "talk2:green-box:check:prompt": "You know the steps, but not which box to use. Ask a useful question instead of guessing.",
    "talk2:green-box:check:hint": (
        "Ask Which box should I use? Or ask whether your grown-up means the green box or the yellow box. "
        "Both questions ask for the missing detail."
    ),
    "talk2:green-box:check:explanation": (
        "That question asks which box to use. Asking about the green and yellow boxes also checks the missing detail without guessing."
    ),
    "talk2:green-box:plan:prompt": (
        "Your grown-up answers, 'Use the green box.' Tell both steps: put the card in that box, then put the box on the mat. Use First and Then."
    ),
    "talk2:green-box:plan:hint": (
        "Start with First, I will or First, I'll. Put the card in the green box first. "
        "Then I will or Then I'll introduces putting the box on the mat."
    ),
    "talk2:green-box:plan:explanation": (
        "First and Then show the requested order: the card goes in the green box before the box goes on the mat. "
        "Another order can be grammatical but would change this plan."
    ),
    "talk2:green-box:repair:prompt": (
        "Your partner thinks you meant the yellow box. You mean the green box. Build a reply that clears up the mix-up."
    ),
    "talk2:green-box:repair:hint": (
        "Begin with I mean or I meant. Name the green box, add not, and finish by naming the yellow box."
    ),
    "talk2:green-box:repair:explanation": (
        "Both I mean and I meant can clear up this message. The green box is the one you mean; not sets it apart from the yellow box."
    ),
    "talk2:small-folder:context": (
        "Pretend you are arranging paper pieces with your grown-up. There are small and large folders, a picture and a book. "
        "Your grown-up says, 'Put the picture in a folder. Then put the folder beside the book.' The folder has not been named yet."
    ),
    "talk2:small-folder:check:prompt": "You know the steps, but not which folder to use. Ask a useful question instead of guessing.",
    "talk2:small-folder:check:hint": (
        "Ask Which folder should I use? Or ask whether your grown-up means the small folder or the large folder. "
        "Both questions ask for the missing detail."
    ),
    "talk2:small-folder:check:explanation": (
        "That question asks which folder to use. Asking about the small and large folders also checks the missing detail without guessing."
    ),
    "talk2:small-folder:plan:prompt": (
        "Your grown-up answers, 'Use the small folder.' Tell both steps: put the picture in that folder, "
        "then put the folder beside the book. Use First and Then."
    ),
    "talk2:small-folder:plan:hint": (
        "Start with First, I will or First, I'll. Put the picture in the small folder first. "
        "Then I will or Then I'll introduces putting the folder beside the book."
    ),
    "talk2:small-folder:plan:explanation": (
        "First and Then show the requested order: the picture goes in the small folder before the folder goes beside the book. "
        "Another order can be grammatical but would change this plan."
    ),
    "talk2:small-folder:repair:prompt": (
        "Your partner thinks you meant the large folder. You mean the small folder. Build a reply that clears up the mix-up."
    ),
    "talk2:small-folder:repair:hint": (
        "Begin with I mean or I meant. Name the small folder, add not, and finish by naming the large folder."
    ),
    "talk2:small-folder:repair:explanation": (
        "Both I mean and I meant can clear up this message. The small folder is the one you mean; not sets it apart from the large folder."
    ),
    "talk2:striped-tray:context": (
        "Pretend you are moving paper pieces with your grown-up. There are striped and plain trays, a paper star and a picture. "
        "Your grown-up says, 'Put the paper star on a tray. Then put the tray beside the picture.' The tray has not been named yet."
    ),
    "talk2:striped-tray:check:prompt": "You know the steps, but not which tray to use. Ask a useful question instead of guessing.",
    "talk2:striped-tray:check:hint": (
        "Ask Which tray should I use? Or ask whether your grown-up means the striped tray or the plain tray. "
        "Both questions ask for the missing detail."
    ),
    "talk2:striped-tray:check:explanation": (
        "That question asks which tray to use. Asking about the striped and plain trays also checks the missing detail without guessing."
    ),
    "talk2:striped-tray:plan:prompt": (
        "Your grown-up answers, 'Use the striped tray.' Tell both steps: put the paper star on that tray, "
        "then put the tray beside the picture. Use First and Then."
    ),
    "talk2:striped-tray:plan:hint": (
        "Start with First, I will or First, I'll. Put the paper star on the striped tray first. "
        "Then I will or Then I'll introduces putting the tray beside the picture."
    ),
    "talk2:striped-tray:plan:explanation": (
        "First and Then show the requested order: the paper star goes on the striped tray before the tray goes beside the picture. "
        "Another order can be grammatical but would change this plan."
    ),
    "talk2:striped-tray:repair:prompt": (
        "Your partner thinks you meant the plain tray. You mean the striped tray. Build a reply that clears up the mix-up."
    ),
    "talk2:striped-tray:repair:hint": (
        "Begin with I mean or I meant. Name the striped tray, add not, and finish by naming the plain tray."
    ),
    "talk2:striped-tray:repair:explanation": (
        "Both I mean and I meant can clear up this message. The striped tray is the one you mean; not sets it apart from the plain tray."
    ),
}
DISTRACTORS = {
    ("green-box", "check"): "underwater.",
    ("green-box", "plan"): "paint the moon.",
    ("green-box", "repair"): "a sleepy cloud.",
    ("small-folder", "check"): "on the moon.",
    ("small-folder", "plan"): "tickle a cloud.",
    ("small-folder", "repair"): "a dancing mountain.",
    ("striped-tray", "check"): "inside a rainbow.",
    ("striped-tray", "plan"): "hug the moon.",
    ("striped-tray", "repair"): "a purple sunrise.",
}


def _reply_parts(identity, role):
    """Return exact useful phrase paths, without consulting authored answers."""
    noun, correct, misheard, first_action, second_action = TRUTHS[identity]
    if role == "check":
        return (("Which", f"{noun} should I use?"),
                ("Do you mean", f"the {correct}", "or", f"the {misheard}?"))
    if role == "plan":
        return tuple((first, first_action, then, second_action)
                     for first in ("First, I will", "First, I'll")
                     for then in ("Then I will", "Then I'll"))
    return tuple((beginning, f"the {correct},", "not", f"the {misheard}.")
                 for beginning in ("I mean", "I meant"))


def _sentence(parts):
    return re.sub(r"\s+([.?!,])", r"\1", " ".join(parts))


def conversation_repair_catalog(data):
    def require(condition, message):
        if not condition:
            raise ValueError(message)

    def shape(item, fields):
        require(isinstance(item, dict) and set(item) == fields,
                "Check-plan-repair fields differ from the reviewed schema.")

    def text(value):
        require(isinstance(value, str) and bool(value.strip()) and value == value.strip(),
                "Check-plan-repair text must be nonempty trimmed text.")

    def ordinary(value):
        text(value)
        require(not re.search(r"[/<>\[\]]|[\u0250-\u02ffæ]", value),
                "Check-plan-repair requires ordinary text, not phonemes or markup.")
        require(not re.search(
            r"\b(?:I|we) (?:heard you|can hear you|listened to your answer)\b"
            r"|\byour (?:pronunciation|fluency|reading) (?:score|accuracy)\b"
            r"|\byou (?:spoke|read|described) (?:it )?(?:fluently|independently|perfectly)\b"
            r"|\b(?:this|your answer|a correct choice) (?:proves|shows) (?:that )?you (?:can read|decoded|read independently)\b",
            value, re.I), "Written replies cannot establish speech or independent reading.")
        require(".." not in value, "Ordinary sentences cannot contain a double period.")

    shape(data, {"id", "title", "objective", "intro", "model", "guided", "fresh", "ending", "coachText"})
    require(data["id"] == "check-plan-repair", "Check-plan-repair lesson identity differs.")
    # A heading is not the teaching target. Preserve meaning checks below while
    # allowing an incidental title edit or phrase-card presentation order.
    ordinary(data["title"])
    for field, reviewed in (("objective", OBJECTIVE), ("coachText", COACH_TEXT)):
        ordinary(data[field])
        require(data[field] == reviewed,
                "Check-plan-repair teaching guidance differs from the reviewed meaning.")
    catalog = {}

    def line(item, expected):
        shape(item, {"cue", "text"})
        require(isinstance(item["cue"], str) and item["cue"] == expected
                and bool(re.fullmatch(r"talk2:[a-z0-9-]+(?::[a-z0-9-]+)*", item["cue"])),
                "Check-plan-repair cue is foreign, duplicate or linked to the wrong role.")
        ordinary(item["text"])
        require(len(re.findall(r"[A-Za-z]+", item["text"])) >= 3,
                "Check-plan-repair narration must be ordinary sentence text.")
        require(expected in REVIEWED_LINES and item["text"] == REVIEWED_LINES[expected],
                "Check-plan-repair narration differs from its independently reviewed meaning.")
        require(item["cue"] not in catalog, "Check-plan-repair cue identities repeat.")
        catalog[item["cue"]] = item["text"]

    line(data["intro"], "talk2:intro")
    line(data["ending"], "talk2:ending")
    model = data["model"]
    shape(model, {"context", "turns"})
    ordinary(model["context"])
    require(model["context"] == MODEL_CONTEXT,
            "Model context must leave the envelope unidentified until the plan answer.")
    require(isinstance(model["turns"], list) and len(model["turns"]) == 3,
            "Check-plan-repair model needs exactly three ordered turns.")
    for turn, role in zip(model["turns"], ROLES, strict=True):
        shape(turn, {"id", "role", "prompt", "response"})
        require(turn["id"] == f"model-envelope-{role}" and turn["role"] == role,
                "Model identity or check-plan-repair role order differs.")
        line(turn["prompt"], f"talk2:model:{role}:prompt")
        line(turn["response"], f"talk2:model:{role}:response")
        require(turn["response"]["text"] == MODEL_RESPONSES[role],
                "Model must check an unknown detail, plan in order and correct its own message.")

    require(isinstance(data["fresh"], list) and len(data["fresh"]) == 2,
            "Check-plan-repair needs exactly two fresh scenes.")
    all_tasks = set()
    scene_sentences = []
    for scene, identity in zip([data["guided"], *data["fresh"]], SCENARIOS, strict=True):
        shape(scene, {"id", "context", "turns"})
        require(scene["id"] == identity, "Scene identity or guided/fresh order differs.")
        line(scene["context"], f"talk2:{identity}:context")
        require(isinstance(scene["turns"], list) and len(scene["turns"]) == 3,
                "Every scene needs check, plan and repair turns.")
        sentences = set()
        for turn, role in zip(scene["turns"], ROLES, strict=True):
            shape(turn, {"id", "role", "prompt", "tiles", "acceptedOrders", "hint", "explanation"})
            require(turn["id"] == f"{identity}-{role}" and turn["role"] == role,
                    "Task identity or check-plan-repair role order differs.")
            require(turn["id"] not in all_tasks, "Task identities repeat.")
            all_tasks.add(turn["id"])
            for field in ("prompt", "hint", "explanation"):
                line(turn[field], f"talk2:{identity}:{role}:{field}")
            parts = _reply_parts(identity, role)
            required_phrases = {phrase for path in parts for phrase in path}
            distractor = DISTRACTORS[(identity, role)]
            tiles = turn["tiles"]
            require(isinstance(tiles, list) and len(tiles) == len(required_phrases) + 1,
                    "Phrase inventory needs every useful variant and one unrelated distractor.")
            by_id = {}
            by_text = {}
            for tile in tiles:
                shape(tile, {"id", "text"})
                require(isinstance(tile["id"], str)
                        and bool(re.fullmatch(r"[a-z][a-z0-9-]*", tile["id"])),
                        "Phrase identities must be simple lowercase slugs.")
                ordinary(tile["text"])
                require(tile["id"] not in by_id and tile["text"] not in by_text,
                        "Phrase identities and visible phrases must be distinct.")
                by_id[tile["id"]] = tile["text"]
                by_text[tile["text"]] = tile["id"]
            require(set(by_text) == required_phrases | {distractor}
                    and distractor not in required_phrases,
                    "Phrase cards changed a reviewed question, action, contrast or distractor.")
            expected = {tuple(by_text[phrase] for phrase in path) for path in parts}
            orders = turn["acceptedOrders"]
            require(isinstance(orders, list) and len(orders) == len(expected),
                    "Each scene needs two checks, four ordered plans and both repair openings.")
            actual = set()
            for order in orders:
                require(isinstance(order, list) and len(order) in ({2, 4} if role == "check" else {4}),
                        "Useful reply has the wrong phrase count.")
                require(all(isinstance(part, str) and part in by_id for part in order),
                        "Useful reply references an unknown or malformed phrase identity.")
                require(len(set(order)) == len(order), "A useful reply cannot repeat a phrase.")
                require(tuple(order) not in actual, "Useful reply orders repeat.")
                actual.add(tuple(order))
            require(actual == expected,
                    "Replies must ask the missing detail, follow both requested steps or repair the stated contrast.")
            # This second comparison states the target meaning explicitly. It
            # also ensures target paths never rely on an unused/off-scene card.
            rendered = {_sentence([by_id[part] for part in order]) for order in actual}
            require(rendered == {_sentence(path) for path in parts},
                    "Useful replies differ from independent scenario truths.")
            sentences.update(rendered)
        scene_sentences.append(sentences)
    model_sentences = set(MODEL_RESPONSES.values())
    for index, sentences in enumerate(scene_sentences):
        require(not sentences.intersection(model_sentences), "Child tasks must differ from model replies.")
        require(all(not sentences.intersection(prior) for prior in scene_sentences[:index]),
                "Fresh scenes must use new replies.")
    require(len(catalog) == 38 and set(catalog) == set(REVIEWED_LINES),
            "Check-plan-repair must bind exactly thirty-eight ordinary-text cue records.")
    return catalog.copy()
