export type MasteryQuestion = readonly [passage: string, prompt: string, options: readonly string[], correct: number, explanation: string];
export type MasteryLevel = { title: string; focus: string; lessons: readonly string[]; practice: readonly [string, string]; questions: readonly MasteryQuestion[] };
export const masteryLevels: readonly MasteryLevel[] = [
  {
    "title": "Build a sentence",
    "focus": "Naming words, action words, describing words, and pronouns.",
    "lessons": [
      "english-naming-words",
      "english-action-words",
      "story-missing-paintbrush"
    ],
    "practice": [
      "Mia rolls the red ball. It rolls past the little box.",
      "Mia names a person. Rolls tells what she does. Red describes the ball. It stands in for the ball, so we do not have to say the ball twice."
    ],
    "questions": [
      [
        "The blue kite dips.",
        "Which word tells the color of the kite?",
        [
          "Dips",
          "Blue",
          "Kite"
        ],
        1,
        "Blue describes the kite. It is an adjective."
      ],
      [
        "Ravi claps after the song.",
        "Which word tells what Ravi does?",
        [
          "After",
          "Song",
          "Claps"
        ],
        2,
        "Claps is a verb. It tells what Ravi does."
      ],
      [
        "The kitten sits on the mat. It is asleep.",
        "What does it mean here?",
        [
          "The kitten",
          "The mat",
          "The room"
        ],
        0,
        "It stands in for the kitten. The kitten is the one sleeping."
      ],
      [
        "Luna put a shell in a box.",
        "Which word names a thing Luna put in the box?",
        [
          "Put",
          "Shell",
          "In"
        ],
        1,
        "Shell names a thing. It is a noun."
      ],
      [
        "The bag feels heavy.",
        "What does heavy tell us?",
        [
          "What the bag is made of",
          "Where the bag is going",
          "What the bag feels like to lift"
        ],
        2,
        "Heavy describes the bag. A describing word can tell more than just color."
      ]
    ]
  },
  {
    "title": "Connect the clues",
    "focus": "Pronoun references, word meaning, and cause and effect.",
    "lessons": [
      "english-first-sounds",
      "story-shadow-show"
    ],
    "practice": [
      "Luna saw rain, so she put her book in her bag. She kept it there because the rain could make it wet.",
      "She stands for Luna. So connects seeing rain with putting the book in her bag. Because introduces the reason she kept the book there."
    ],
    "questions": [
      [
        "Mia handed Nova a scarf. Nova wrapped it around her neck.",
        "What does it stand for?",
        [
          "The scarf",
          "Mia",
          "The neck"
        ],
        0,
        "It means the scarf, because that is what Nova wrapped around her neck."
      ],
      [
        "The trail was slick after the rain, so Ravi took small steps.",
        "What does slick most likely mean here?",
        [
          "Easy to see",
          "Slippery",
          "Full of turns"
        ],
        1,
        "The rain and Ravi's small steps are clues that slick means slippery."
      ],
      [
        "The window rattled each time the wind blew. Mia shut it, and the rattling stopped.",
        "Which detail best supports the idea that the open window rattled?",
        [
          "Mia was in the room",
          "The wind blew more than once",
          "The rattling stopped after Mia shut the window"
        ],
        2,
        "The change after Mia shut the window is the strongest clue."
      ],
      [
        "Luna set down a puzzle. Nova said, “I can help.”",
        "Who does I mean in the words ‘I can help’?",
        [
          "Nova",
          "Luna",
          "Both children"
        ],
        0,
        "I means the person speaking. Nova is the speaker."
      ],
      [
        "Ravi packed dry socks because the field was wet.",
        "Which part explains why Ravi packed the socks?",
        [
          "Ravi packed",
          "Because the field was wet",
          "Dry socks"
        ],
        1,
        "Because introduces a reason. The wet field is Ravi's reason."
      ]
    ]
  },
  {
    "title": "Think like a storyteller",
    "focus": "Using two clues, clarifying sentences, and finding the bigger idea.",
    "lessons": [
      "english-little-grammar",
      "story-shadow-show"
    ],
    "practice": [
      "The kite leaned left three times. Nova shortened one tail, then watched it fly straight.",
      "We cannot see what Nova thought, but she changed one thing and checked what happened. That tells us how she investigated the problem."
    ],
    "questions": [
      [
        "Luna told Nova that she could carry the box.",
        "Which rewrite names both the person carrying and the thing being carried?",
        [
          "Luna told her she could carry it.",
          "Luna said, “Nova, you can carry the box.”",
          "She said Nova could carry it."
        ],
        1,
        "Naming Nova and the box makes the meaning clear without guessing what she or it refers to."
      ],
      [
        "Ravi's tower fell twice. He used wider blocks at the bottom and kept the height the same. This time it stood.",
        "Which detail makes the test fairer?",
        [
          "Keeping the tower the same height",
          "Building the tower for the third time",
          "Seeing the tower stay up"
        ],
        0,
        "Keeping height the same helps him judge what changed when he used wider blocks."
      ],
      [
        "Mia kept looking at the door. Her music sheet was still on the stand. When she heard her friend's voice outside, she smiled and waved.",
        "What is the best-supported guess?",
        [
          "Mia wanted to start the music alone.",
          "Mia was trying to memorize the song.",
          "Mia was waiting for her friend."
        ],
        2,
        "Looking at the door and smiling when her friend arrived are two clues that fit together."
      ],
      [
        "Nova walked across the room. In another version, Nova tiptoed past the sleeping dog.",
        "Why is tiptoed a better verb for the second version?",
        [
          "It shows how Nova moved without waking the dog.",
          "It tells us what the dog looks like.",
          "It changes who walked across the room."
        ],
        0,
        "Tiptoed is a more precise verb: it shows Nova moved quietly and carefully."
      ],
      [
        "Luna guessed a lost mitten was outside. Ravi spotted dry mud under the coat rack. They checked the rack together and found it behind a boot.",
        "What bigger idea fits the whole story?",
        [
          "A first guess is usually enough.",
          "A clue can help you change your mind and know where to look.",
          "You should always look outside before looking indoors."
        ],
        1,
        "They changed their first guess after finding a clue, then checked the new idea."
      ]
    ]
  }
];
export const masteryMinimumAge = 5;
export const masteryPassScore = 4;
export function masteryActivityId(level: number) { return 'mastery:' + level; }
export function isMasteryActivity(activityId: string) { return activityId.startsWith('mastery:'); }
type Ledger = readonly { profileId: string; activityId: string }[];
export function masteryPassed(completions: Ledger, profileId: string) {
  const owning = new Set(completions.filter(c => c.profileId === profileId).map(c => c.activityId));
  let passed = 0;
  while (passed < masteryLevels.length && owning.has(masteryActivityId(passed + 1))) passed++;
  return passed;
}
export function masteryScore(level: number, answers: readonly number[]) {
  const questions = masteryLevels[level - 1]?.questions;
  if (!Number.isInteger(level) || !questions || answers.length !== questions.length) return null;
  if (questions.some((q, i) => !Number.isInteger(answers[i]) || answers[i]! < 0 || answers[i]! >= q[2].length)) return null;
  return questions.reduce((total, q, i) => total + Number(answers[i] === q[3]), 0);
}
