# Parent-directed English courses — proposal

Research and source audit: December 15, 2026. Baseline: private V2 `55e158f`. This document proposes the next course iteration; it does not describe implemented chapters or establish learning outcomes. No lesson/source, narration, family data or hosting changes were made in this research pass.

## Product decision

Maninder reports that the older experience feels too basic and wants letters, words, sentence construction and natural English fluency prioritized. His clarification is decisive: parents choose each child's goals and starting point, and those inputs determine the chapters. Do not make age or a compulsory diagnostic choose the course. Preserve this decision ahead of the previous Patterns-first proposal.

Keep two connected strands: **reading words/text** and **expressing ideas through sentences/conversation**. A child can understand rich spoken language while needing reading support, or read words while needing help forming their own ideas. Let parents choose different starting points in each strand. Big Explorer is a profile label, not a demonstrated skill level. Age informs suitable themes and presentation; it does not prove mastery.

## What the current app actually offers

- Ages five/six see eight English catalog entries, beginning with feelings, home/outdoor vocabulary and fixed useful phrases, then beginning sounds and noun/verb/adjective identification. See `src/data/curriculum.ts:57–80`.
- Ordinary grammar, articles and sentence assembly are reserved for ages seven/nine (`curriculum.ts:81–100`). Sentence assembly has only three fixed items. A seven-year-old who can already construct these needs a stronger next step; a ready five-year-old should not be excluded merely by this age filter.
- The shared guided entry opens the same picnic fruit lesson regardless of parent goals (`LearningApp.tsx:90`, `tutorLesson.json:35–61`). Its naming/matching task is unsuitable as the universal older-child tutor entry.
- `PathFlow.tsx:82–83` numbers filtered catalog items as levels. Those positions do not encode a cumulative English course or its prerequisites.
- V2 navigation renders neither `MasteryLevels` nor `PlannedLearningShelf`. Existing grammar teachers/checks and the child-facing parent plan are therefore absent from the normal V2 entry, although their components and isolated tests remain. Restore reachable entries before claiming their coverage. Parent reports alone do not establish child access.
- Reuse the existing sentence tiles, recorded word-job teachers, retelling, local notes and PIN-gated plan tools. They need integration and richer authored tasks. Existing completion button presses, selected answers and replay recordings do not measure spoken fluency or independent reading.

## Research and what it supports

| Source | Finding and proposed use |
| --- | --- |
| [AMS early childhood](https://amshq.org/about-us/inside-the-montessori-classroom/early-childhood/) and [AMS elementary](https://amshq.org/about-us/inside-the-montessori-classroom/elementary/) | Hands-on language work progresses through sound/letter relationships, word and sentence construction; elementary grammar and sentence analysis examine how sentences work. Adapt this to movable letter/word tiles, clear demonstrations and meaningful language choices. This app adaptation is Montessori-inspired, not a complete Montessori classroom program. |
| [IES foundational reading guide](https://ies.ed.gov/ncee/wwc/PracticeGuide/21/i) | Connect sounds to letters, explicitly teach word reading and use connected text, alongside vocabulary/narrative language. A set of object names or grammar-label quizzes is insufficient as the whole reading course. |
| [UFLI Foundations](https://ufli.education.ufl.edu/foundations/) | A structured routine combines review, explicit new instruction and application to words/text. Borrow the teaching pattern for original short sessions. Do not reproduce its lessons or claim the app implements the full program. |
| [CKLA tools](https://www.coreknowledge.org/ckla-tools/) | Early reading/writing skills and listening/knowledge development are distinct strands. Use controlled text for reading practice and richer narrated material for language/comprehension; label the two honestly. |
| [Kumon US reading progression](https://www.kumon.com/reading-program) | Its published sequence moves from early reading into sentence structure, paragraph understanding and interpretation. Borrow small, cumulative skill steps; our parent-selected starting chapters are a product choice, not a claim that Kumon uses our setup flow. |

These sources inform the proposal. They do not validate this app's effectiveness or justify making every child of the same age start at the same point.

## Public repository comparison

Actual activity/content files were inspected read-only. No repository code, worksheets, stories, illustrations or audio were imported.

| Repository/source | Verified structure | What to borrow |
| --- | --- | --- |
| [GCompris English grammar data](https://github.com/gcompris/GCompris-qt/blob/master/src/activities/grammar_analysis/resource/grammar_analysis-en.json), [authoring guide](https://github.com/gcompris/GCompris-qt/blob/master/src/activities/grammar_analysis/README.md) | Seven English levels with explicit objectives and word-class targets. Early sets distinguish noun/determiner, pronoun/verb and adjective combinations. The guide's sample groups are not the same as the shipped English sequence. | Chapters with a stated language target and fresh sentence examples, moving from one target to mixed application. Add sentence creation and conversation; identifying word classes alone is insufficient. |
| [Feed The Monster generator](https://github.com/curiouslearning/ftm-automation/blob/master/level_generation/README.MD), [US level 1](https://github.com/curiouslearning/ftm-languagepacks/blob/master/USENGLISH/levels/level1.xml), [US level 100](https://github.com/curiouslearning/ftm-languagepacks/blob/master/USENGLISH/levels/level100.xml) | Authored target/type/notes rows, matching and word assembly, with cumulative distractors. The sampled US files progress from single letters to consonant clusters. | An explicit sound/spelling inventory and cumulative word practice, separated from sentence/conversation ability. Upstream level numbers are not ages or our chapter labels. Timed matching is not a fluency assessment. |
| [Storybooks Canada English source](https://github.com/global-asp/sbc-source/tree/master/en), [short repeated structures](https://www.storybookscanada.ca/stories/en/0008/), [longer narrative](https://www.storybookscanada.ca/stories/en/0006/) | Attributed story files and graded text complexity, from repeated sentences to paragraphs/dialogue. | Original short stories with increasing linguistic complexity and retelling/reason questions. Story difficulty labels do not constitute a phonics sequence. Audio/accent suitability was not auditioned. |

Inspect relevant file/content licenses before any future reuse: [GCompris activity license](https://github.com/gcompris/GCompris-qt/blob/master/src/activities/grammar_analysis/ActivityInfo.qml), [FTM software/content license](https://github.com/curiouslearning/FeedTheMonster/blob/master/LICENSE), [language-pack license](https://github.com/curiouslearning/ftm-languagepacks/blob/master/LICENSE) and [Storybooks source attribution](https://www.storybookscanada.ca/about/source/). The recommendation is original content within our existing app, using these activity patterns as design references.

## Parent choices → chapter plan

Within the existing grown-up area, for each child:

1. Choose goals: speaking/conversation, sentence building/grammar, reading/spelling, or understanding stories. More than one goal is possible.
2. Choose a comfortable starting point for each selected strand, with concrete examples. Include “Show me examples” for a parent who is unsure; do not force a test.
3. Preview the resulting chapter list, objective and a sample task; explicitly save. The child then sees that plan and its next lesson.
4. Parents may reorder, skip, revisit or change the starting chapter later. Earlier progress stays intact; choosing a chapter does not award mastery. Explain suggested foundations without silently imposing an age-based lock.

Example: “Sentence building + conversation; already uses short sentences” proposes **Expand an idea → Everyday grammar → Questions and reasons → Conversation and retelling**. “Reading; knows some letter sounds” proposes **Sound links → Blend/build words → Known spelling patterns → Short connected text**. These are selections from reviewed, authored chapters, not unrestricted AI-generated courses.

## Proposed chapter map

This is an initial scope, not fixed age grades or a promise of a complete school syllabus. Parents can enter at a useful chapter; the speaking strand need not wait for decoding mastery.

| Chapter | Purpose and sample work | Evidence to keep distinct |
| --- | --- | --- |
| Letters and sounds | Match print to sounds; blend/segment a controlled set; manipulate letters to change a word. Move beyond alphabet-name recall. | Demonstrated sound/letter task versus hearing the reference. |
| Word builders | Read and assemble words from taught patterns; introduce consonant digraphs, blends and common vowel patterns in a reviewed sequence; explicitly teach unusual high-frequency spellings. | New word application versus remembering a practiced answer. |
| Build a complete sentence | Combine who/what with an action and its necessary details; order words, capitals, spacing and end marks; explain what changes when words move. | Constructing an idea versus identifying a noun from choices. |
| Expand and repair an idea | Add where/when/how; use pronouns, singular/plural, agreement and simple tense in context; repair a sentence and explain the choice. | Guided correction versus a fresh independent task. |
| Questions, reasons and conversation | Ask/answer meaningful questions; request clarification; join ideas using and/but/because; apply language in a short scripted exchange. | Spoken practice/parent observation versus an automatically checked tile response. |
| Read, tell and explain | Controlled reading passages, richer supported read-alouds, phrasing/expression, sequencing, retelling and reasons with clues; create a different ending or explain an opinion. | Listening comprehension, independent reading and original expression as separate activities. |

Keep familiar vocabulary as optional support. The learning demand should grow: naming a dog, constructing “The dog runs,” adding where/why, and explaining a story event are different tasks even when familiar nouns recur. Avoid replacing basic words with obscure words merely to make a screen look harder.

## First pilot: Sentence Workshop

Prioritize parent learning choices and one complete sentence unit over a broad cosmetic refresh or the Patterns pilot. Start with three original lessons: **Who does what?**, **Add a useful detail**, **Ask and explain**. Provide supported and more challenging variants selected by the parent.

One short session should:

1. Let the selected guide demonstrate a clear sentence and its meaning.
2. Let the child build/change it with tiles and a tap/keyboard alternative, then optionally say it aloud. Example: “The dog runs” → “The small dog runs through the park.” This is a sentence/language example, not a beginner decodable-text claim.
3. Ask a relevant follow-up such as where it runs; wait for an explicit response before continuing. Scripted choices can change the scene and explanation.
4. Explain an error specifically, model a repair and offer a different example.
5. End with a fresh task using the same skill and less support, plus a practical parent/child conversation prompt.

Use the existing distinct guide voices with General American references. Keep home accents respected. No passive page of uninterrupted narration; the child should regularly construct, choose, change or explain something. Spoken practice can be parent-observed; the guide must not pretend it heard or assessed an unrecognized reply.

## Implementation order and acceptance

1. **Repair V2 entry coverage:** restore a child-visible route to existing richer grammar and parent-chosen work. Add a test from the real app entry, not only isolated component rendering. Preserve existing unlocks and per-profile data.
2. **Parent learning choices:** save goals/entry chapters per child and render the resulting course on the child side. Reuse existing gated parent tools; extend the current activity plan rather than leaving a second disconnected plan. Verify save/reload, profile switching, edits/cancel and failed writes, using synthetic data.
3. **Sentence Workshop:** implement the three-lesson pilot, teacher/practice/fresh-check loop, reviewed text and bundled cues. Verify new examples, targeted feedback, independent versus supported status and reachable narration with all guides. Listening and actual spoken quality remain human checks.
4. **Expand the approved course map:** develop a reviewed sound/spelling sequence and controlled texts, plus richer conversation/story units. Preserve old completions; do not reinterpret them as mastery of new objectives. Parent choice always remains revisitable.

For every implementation iteration: TypeScript, relevant behavior tests, actual private browser entry, keyboard/touch, narrow layout, muted/replay/error states and independent learner persistence. Keep the private V2 publication hold. No public release or Android speech enablement follows from this proposal. Audio playback, a correct tap or a saved recording must not be reported as measured fluency, pronunciation accuracy or independent reading.
