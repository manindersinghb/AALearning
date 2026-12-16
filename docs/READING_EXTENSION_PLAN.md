# Four more links and meaningful short lines

Original second reading unit authored December 16, 2026, following private first-pilot checkpoint `b25ba40`. This is a cumulative extension, not a complete phonics program or a claim of measured fluency. The integration owner records UI, audio and browser acceptance in `DELIVERY_PLAYBOOK.md`; this document alone does not establish that those checks passed.

## Source-informed design choices

The [IES foundational reading practice guide](https://ies.ed.gov/ncee/wwc/PracticeGuide/21/i) distinguishes sound/letter work, word decoding/writing and connected text, alongside vocabulary and language development. The [UFLI Foundations overview](https://ufli.education.ufl.edu/foundations/) describes review, explicit instruction, word work and application to connected text. Reviewed on December16. These principles support our short cumulative activities; the particular letters, word chain and sentences below are our original design choices, not UFLI's lesson order or imported curriculum. No upstream text, images or audio are copied.

The [first reading plan](READING_PILOT_PLAN.md) documents public-repository structure and phonics/source limits already reviewed. Its whole-word versus individual-sound distinction remains: do not turn raw letters, IPA, letter names or vowel-added consonants into supposed phoneme audio. Whole-word references still require actual pronunciation/listening review; successful synthesis, decoding and hashing cannot establish their suitability.

## Cumulative teaching inventory

Previously introduced: `m, a, s, t, p, i, n` with their first-unit values. Add these four case pairs:

| New link | Whole-word example and target position | Teaching limit |
| --- | --- | --- |
| o/O → /ɑ/ | Middle of `pot` | Short-o reference in General American English; the letter has other values in later patterns. |
| c/C → /k/ | First of `cat` | Hard c only here; no soft-c pattern introduced. |
| d/D → /d/ | First of `dig` | Quick stop sound; adult models without an added vowel. |
| g/G → /ɡ/ | First of `gap` | Hard g only here; no soft-g pattern introduced. |

Reference cards and sound choices use these positions accurately. The middle-o task requires the shared sound-position type to accept `middle`; silently calling the middle sound a first/last sound is unacceptable. All answer/distractor letters belong to the cumulative eleven-letter inventory, even when a distractor is from the first unit. An adult reviews earlier links before starting. Respect a child's home accent; no spoken-answer assessment is made.

## Whole-word spelling chain

**dot → pot → pod → cod → cot → cat → cap → gap**

Eight CVC targets, each with three unique letters and one introduced-letter distractor. Every transition changes exactly one letter; first, last and middle changes are represented. The UI retains explicit Check/Continue, undo/reset and targeted hints. Hearing a word before assembling its letters is spelling/encoding practice, followed by optional adult-modeled blending. It does not prove unseen-word reading.

The proposed initial `dog` was replaced before synthesis because its vowel is variable: [Merriam-Webster's dog entry](https://www.merriam-webster.com/dictionary/dog) lists two pronunciations. The revised chain avoids using dog/dot to imply an invariant vowel. Whole-word references are `Dot.`, `Pot.`, `Pod.`, `Cod.`, `Cot.`, `Cat.`, `Cap.`, `Gap.` and `Dig.`. The nine references plus prompts/feedback are ordinary text, not isolated sound inputs. Canonical text is [readingExtension.json](../src/data/readingExtension.json); all50 cue IDs are in its `lines` table under `reading2:`. Exact matching clip identities may reuse already bundled audio during root integration; do not assume50 distinct new files per voice before checking.

Define less familiar vocabulary with the child before spelling: a **pod** can be a case around plant seeds; **cod** is a kind of fish; a **cot** is a small bed; a **cap** is a hat; a **gap** is a space between things. Choose one familiar meaning of **pot**, such as a plant container or cooking container. These adult explanations are outside the controlled reading text.

## Controlled print-first meaning

Text A: **Dan can dig. Sam can mop. Dan can sit.**

Question: **Who can dig?** Choices: **Dan** (first, correct), **Sam**. A retry points to the sentence containing dig; it explains that Sam is linked to mop in these lines.

Text B: **Sam can dig. Pam can mop. Pam can sit.**

Question: **Who can sit?** Choices: **Sam**, **Pam** (second, correct). A retry points to the final sentence; it explains that Sam is linked to dig. The correct person, target action and correct button position differ between passages. The child is asked to connect a name and action in print, not infer an unstated sequence of completed events: **can describes ability**, and does not say that the action happened.

The child-text dictionary is exactly `Dan`, `Sam`, `Pam`, `can`, `dig`, `mop`, `sit`. Every token uses introduced CVC links. Before reading, explicitly blend **can** as /kæn/ and explain being able to do something. [Merriam-Webster's can entry](https://www.merriam-webster.com/dictionary/can) lists reduced and stressed forms as well as the ability meaning. Naturally unstressed can may reduce in connected speech; our adult guidance models the clear whole word and explains that difference instead of presenting a reduced vowel as the introduced short-a value. Introduce all three names aloud and bridge capitals D, S and P. Briefly act out dig, mop and sit before the text without revealing the answer. No untaught `the`, `is`, `I`, digraph, consonant cluster, inflectional ending or irregular high-frequency spelling is hidden in the controlled print. Questions/coaching use richer supported language outside it.

Print appears before optional **Hear these lines**. Adult help, hints and references remain available. Passage support status must stay honest after wrong answers, reference/coach use and resets; a new passage starts a new draft. Narrating only the question does not mean the passage reference was played. A matching comprehension choice is not proof of independent reading, pronunciation or fluent speech.

## Integration and remaining acceptance

Root integrates the three course entries `more-sound-links`, `more-blend-and-build`, `more-short-text`, with revisitable parent-selected starts. Preserve existing chapter IDs/starts, profiles, extra plans, discoveries and old clip identities. Do not add a compulsory diagnostic, mastery gate, completion event, microphone, recognition or schema change. Keep V2 private and leave active family lessons untouched; test with synthetic profiles on a separate origin.

Content guards cover the cumulative letter/value inventory, exact target position, solvable unique shuffled tiles, one-letter changes, controlled dictionary, subject-action answer keys, distinct answer positions and exact cue coverage. UI and browser acceptance must separately cover actual parent/course entry, explicit progression, edits/relocking, support status, mute/error/replay/cleanup, keyboard/phone use and learner isolation. Family listening, audible screen-reader and Android behavior remain open until actual evidence exists. Fresh print-first word matching and further reading/conversation expansion remain subsequent work; this unit does not claim to complete them.

Content-owner verification, December16: the six new data checks and six prior-pilot data checks passed (12 tests in2 suites). Narrated lines frozen for integration: JSON file SHA256 `de82ba311a76933fe83b3d35c16992e8bae8fe42f04a7e23d525c085e6fbf61d`; SHA256 of `JSON.stringify(lines)` is `c48810463176697ce1847faa935db56cfb38e906df6dd2fae41b268b6b526608`. This is source/contract evidence only. Integration, synthesis/playback, family listening and device acceptance are recorded separately by their owners.

Integration-owner verification, December16: all336 tests/46 suites,TypeScript and5 Python contract guards passed; post-bankTypeScript/15 audio checks passed. Actual synthetic browser parent/start/save/cancel/reload, every sound/spelling/meaning round, keyboard/390px/mute/cleanup and6voice reference requests passed.300 new MP3s activate the3,146-clip bank with every prior record preserved. The reviewed export was promoted additively to private8096 with exact served-byte verification; no family tab reload or public release. Full receipts and open human/device gates remain in `DELIVERY_PLAYBOOK.md`. Fresh print-first word matching and broader curriculum expansion remain subsequent work.
