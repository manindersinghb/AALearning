# Read little scenes

Original third connected-text application authored December17, 2026, after private Read and match checkpoint `493619c`. It applies the eleven earlier letters to three short scenes while explicitly introducing extra word uses and a consonant blend with a grown-up. It is not a complete reading course or an assessment of independent reading or spoken fluency. The integration owner records actual tests, audio and browser acceptance in `DELIVERY_PLAYBOOK.md`.

## Scope and provenance

The [English curriculum redesign](ENGLISH_CURRICULUM_REDESIGN.md), [first reading plan](READING_PILOT_PLAN.md) and [cumulative extension plan](READING_EXTENSION_PLAN.md) already record the reviewed source principles: systematic sound/letter and word work, meaningful connected text, and language development alongside reading. This unit is an original application of that direction. Its scenes, questions, choices and coaching are authored for this app; no external curriculum text, illustration, code or audio is copied. The three scenes and their particular order are product/content choices, not a source curriculum's prescribed sequence or evidence of effectiveness.

The existing ability passages ask which person can do an action. These new scenes instead ask the reader to connect a place to the correct subject, follow the order of two received objects while excluding a later action, and read a subject formed from two names linked by **and**. Rich questions and adult explanations sit outside the limited child print. There is no new picture that gives away the answer, isolated-phoneme synthesis, compulsory diagnostic, age gate, score, completion event or microphone use.

## Child print and teaching demands

Every child-passage letter belongs to the earlier inventory `m, a, s, t, p, i, n, o, c, d, g`, with capital forms allowed. The exact case-sensitive word inventory is `Sam, sat, on, a, mat, A, cat, Dan, got, cap, map, Pam, can, dig, mop, and, Tim`. Familiar letters alone do not establish that every new word or phrase is independently decodable.

Before the scenes, a grown-up reviews earlier sound values and models these whole words with unrelated examples:

- **a** introduces one thing. Natural unstressed a often has a reduced vowel, rather than the earlier short-a value. Do not present it as that earlier sound in every sentence.
- **on** expresses position. A neutral example with other objects can teach the relation without revealing the cat question's answer.
- **and** links two names in this unit. Its final consonant blend and natural reduced connected-speech forms need explicit modeling.
- **sat** and **got** describe completed events: sat is the past form of sit; got is the past form of get, with received used here. No inflectional rule is inferred from these word pairs.
- **can** continues to mean being able to do something. It does not establish a completed action or that two people acted at the same time. Review the clear whole word and natural connected-speech differences with the child.

Introduce Sam, Dan, Pam and Tim aloud, bridge their initial capitals to lowercase, and explain sentence-initial A and periods. Respect home accents; references model General American English without grading the child's speech. These are whole-text references with adult word support, not new isolated sound clips.

## Three literal meaning questions

| Passage | Question and choices | Evidence and distinction |
| --- | --- | --- |
| **Sam sat on a mat. A cat sat on Sam.** | **Where did the cat sit?** — on Sam (first, correct); on a mat | The last sentence supplies on Sam. The other location belongs to Sam in the first sentence. Ask the child to point to the relevant sentence. |
| **Dan got a cap. Dan got a map. Dan sat.** | **What did Dan get last?** — a cap; a map (second, correct) | The second got sentence supplies the last object received. Dan sat is a later action, not another object received. The question does not ask for the final event. |
| **Pam can dig. Sam can mop. Pam and Tim can dig.** | **Who can dig in the last sentence?** — Pam and Tim (first, correct); Pam and Sam | And joins Pam and Tim in that sentence. Sam is linked to mop in the middle sentence. No claim is made that Sam cannot dig, that either person has already dug, or that Pam and Tim acted simultaneously. |

These targets differ in question type and correct position while using two text choices each. Correct feedback explains the actual relation. Retry feedback identifies the source of a plausible confusion and redirects the child to print, with no score or claim that the app heard an answer.

## Canonical content and integration

[readingScenes.json](../src/data/readingScenes.json) is the single authored source: `{graphemes: [], lines, texts}`. The typed wrapper exports `readingScenes`, `readingScenesCueText` and `readingScenesLines()`. It reuses `ReadingTextsLesson`/`ReadingPassage`; it does not change older authored units.

There are exactly **16** ordinary-text narration cues under `scenes:texts:`: one intro and, for each of three passage IDs `cat-on-sam`, `dan-cap-map`, `pam-tim-dig`, one exact text reference, one question, one hint and two choice feedback lines. No separate pronunciation or phoneme inputs are synthesized. Root integrates parent chapter `Read little scenes` and reading kind `scene-texts`; earlier saved starts, progress and extra plans must remain compatible. Three passages need **Next passage** and a clear final return label rather than a promise of only one other passage.

The shared print-first flow keeps optional reference/help and support status visible. Reading a question alone must not count as opening the passage reference. Wrong answers and adult/reference/hint use mark support; resetting the same passage must not erase that status, while a new passage clears its draft. A text choice does not demonstrate independent reading. An optional invitation to tell or act out another scene encourages oral language without recognizing or scoring speech.

Content checks cover the exact controlled dictionary, case/letter inventory, different literal answer relations, unique valid choice/cue IDs, varied correct positions and all16 canonical narration references. Root separately verifies parent/course entry, all three passages and wrap/reset, support boundaries, six-guide routing, mute/error/playback cleanup, phone/keyboard use, profile isolation, full-bank preservation and the reviewed private export. Keep V2 private; leave real family lessons untouched. Family listening, audible screen-reader and actual Android/microphone/APK/offline/backup/transfer/recognition checks remain open until actual evidence is recorded. Richer conversation/story units and the separate planning-only Writing proposal are not completed by this content.

Content-owner verification, December17: all six data checks passed, including exact dictionary/cumulative letter checks and the three independently derived literal answer relations. Repository TypeScript passed after integration. The16-cue narration source is frozen: JSON file SHA256 `d8ff5ceb60d8b1e6fe629fffe9302871a8928876f9a85b9eba81bbc83fbda90f`; SHA256 of `JSON.stringify(lines)` is `002cfb4c85018c22ebd0ef25398f181d6c1afd9b08055cdd63ff5c2e8dfa6fba`. These are source/contract checks; actual playback, browser and listening evidence is recorded separately by the integration owner.

## Integration acceptance — December17, 2026

Browser verified and available at private8096. Full383 tests/50 suites, TypeScript, six Python guards/48 invalid cases, fifteen post-bank voice checks, the complete decoded/hash bank and runner release export passed. Actual synthetic parent save/cancel/reload, all three question/retry/wrap/support boundaries, six distinct guide routes, muted, keyboard,390px and sibling checks passed. All3,398 old records were preserved;96 new MP3s bring the bank to3,494 entries/3,446 unique clips. The exact reviewed index/three scripts are served privately; no family tab/storage or public deployment was changed. Detailed receipts and remaining conversation, human and native gates are in DELIVERY_PLAYBOOK.md. This is no claim of independent reading, pronunciation or spoken-fluency measurement.
