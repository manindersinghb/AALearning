# Parent-supported reading pilot

Research and original content authored December 15, 2026, after private Sentence Workshop checkpoint `d113152`. This is a small first unit, not a complete phonics curriculum, a reading assessment or evidence of fluent speech. Integration, generated narration, actual listening and browser acceptance have separate evidence in the delivery playbook.

## Teaching decisions and sources

Use explicit sound/print links, controlled word work and then short connected text. The [IES foundational reading guide](https://ies.ed.gov/ncee/wwc/PracticeGuide/21/i) recommends linking speech sounds to letters, teaching word decoding/writing and reading connected text, alongside language development. The [UFLI Foundations overview](https://ufli.education.ufl.edu/foundations/) separates review, explicit new instruction, decoding/encoding and application to text. These principles inform our original tasks; neither source validates this app or makes it an implementation of their full program.

Sound quality is a teaching constraint. [FCRR/Florida Department of Education phonics guidance, pages 1–2](https://fcrr.org/sites/default/files/media/projects/essentials-for-reading-success/reading-components/Phonics%20Resources.pdf) distinguishes continuous from stop sounds, warns against adding an extra vowel after a stop consonant, and begins its word-type progression with VC/CVC words. Therefore the pilot uses whole-word narration and a grown-up's separate sound model. Do not synthesize raw letters, letter names, IPA strings or vowel-added consonants and label them phonemes.

The actual public [Feed The Monster level-generator documentation](https://github.com/curiouslearning/ftm-automation/tree/master/level_generation) defines authored targets/task types and distractors drawn from previously introduced targets. Its matching and spelling modes illustrate why our tasks need explicit evidence labels. The [language-pack repository documentation](https://github.com/curiouslearning/ftm-languagepacks) separates level XML, letter audio, word audio and instructions. Borrow cumulative inventories and separate audio roles, not upstream text/assets, timers, scores or level numbers. Earlier repository comparisons remain in [the curriculum proposal](ENGLISH_CURRICULUM_REDESIGN.md).

## Small cumulative inventory

| Stage | Introduced print/sound links | Word work and limits |
| --- | --- | --- |
| Sound links | m/M → /m/, a/A → /æ/, s/S → /s/, t/T → /t/ | Whole words `mat`, `am`, `sat`, `at`. Find the first sound in the first three; find the last sound in `at`. All choices use these four letters. |
| Blend/build | Add p/P → /p/, i/I → /ɪ/, n/N → /n/ | Build `am → at → mat → sat → pat → pan → pin → tin`. These are VC/CVC words with one letter per sound here. Add one sound, then change first, last and middle sounds. No clusters, digraphs or inflectional endings. |
| Short text | Reuse all seven; explicitly bridge capitals S, P and T | `sit` is a new controlled word; `Sam`, `Pam`, `Tim` are regularly spelled names introduced aloud. Teach the visible capitals and punctuation before reading. No new spelling pattern is hidden in the text. |

For reference cards, the target is at the **start** of `mat/am/sat/pat`, the **end** of `at/pan`, and the **middle** of `pin`. Show that position next to the card. `I` on the case-pair card is the capital letter form, not the separately pronounced word *I*. Parent coaching can show IPA and letter names as explanations; these strings are not audio inputs.

## Three interactive lessons

1. **Link letters and sounds** (`sound-links`): show the four case pairs and the whole-word label. A grown-up models the target sound; the child chooses its letter. Use the specific lips/open-vowel/hissing/quick-stop hints. The feedback confirms the selected print relationship, not the child's spoken pronunciation.
2. **Blend and build words** (`blend-and-build`): review the four links, introduce the next three with their reference positions, hear a whole target word and build it with shuffled letters plus a known-letter distractor. Check the spelling explicitly; let the child undo/reset or hear a targeted change hint. A grown-up then points to letters and models blending. Hearing a word before constructing it is encoding/spelling practice. It does not prove the child read an unseen word.
3. **Read short directions** (`short-text`): show controlled print before optional whole-text audio. A grown-up may help; keep listening/support visible for the current passage. Ask about event order and return to the relevant print for a specific hint. Choosing correctly does not establish independent reading or fluency.

Parents choose entry separately for each child, with concrete examples and a revisitable starting chapter. Suggest the inventory needed before later chapters; do not require a diagnostic, age lock, automatic unlock or mastery conversion. Keep the existing `beginning-sounds` chapter ID and existing saved starts/progress. Add blend/build and short-text chapters before the older word-pattern work. Existing completions are not new reading evidence.

## Original controlled texts and questions

Text A:

> Sit, Sam. Sam sat. Sit, Pam. Pam sat.

Question: **Who sat first?** Choices: **Sam** (correct), **Pam**. Hint: go to the beginning and read the first direction and next sentence. Feedback for Pam explains that Pam sat later; correct feedback points to Sam's direction/event.

Text B:

> Sit, Sam. Sam sat. Sit, Tim. Tim sat.

Question: **Who sat last?** Choices: **Sam**, **Tim** (correct). Hint: read the final direction and next sentence. Feedback for Sam explains that Sam sat earlier; correct feedback points to Tim's final event. The changed order target and answer position avoid always rewarding the first name or the same button.

These are brief connected directions/events, not full stories. The controlled child-text dictionary is exactly `Sit`, `Sam`, `sat`, `Pam`, `Tim`. It uses the taught short vowels and consonants only. Do not slip in `a`, `the`, `is`, `I` or `and`: their spelling/sound demands have not been introduced here. Lesson headings, coaching, questions and explanations use richer spoken language and are labeled support outside the controlled reading text.

## Audio and licensing decision

Canonical authored content is [readingPilot.json](../src/data/readingPilot.json); its one `lines` table contains 49 distinct cue IDs, including eight whole-word references and two whole-text references. All audio fields resolve to that table. The [typed wrapper](../src/data/readingPilot.ts) has no profile/model dependency or separate narration copy. Retain the existing approved guide voices; synthesize only full words and ordinary sentences during development, never an unreviewed isolated sound.

No external audio or curriculum text is imported. The [FTM core license](https://github.com/curiouslearning/FeedTheMonster/blob/master/LICENSE) distinguishes BSD-2-Clause software from CC-BY-4.0 digital content in that repository. The separate [language-pack license](https://github.com/curiouslearning/ftm-languagepacks/blob/master/LICENSE) is BSD-2-Clause. Those are actual upstream licensing statements, not confirmation of provenance, attribution or accent for an individual letter clip. No candidate isolated-phoneme file has been auditioned or cleared for this app. A public teaching video/page alone is not an openly licensed sound pack.

If adult-free isolated-sound models are added later, first select the exact files, record their source/license/attribution, verify General American sound values and blendability by listening, and confirm no letter-name or added-vowel substitution. Until that work is done, keep the explicit parent-supported route. Whole-word clips also need actual pronunciation review; successful decoding/hash/playback checks cannot establish their audible suitability.

## Evidence and acceptance contract

Keep these observations separate: a sound-link **letter choice**, a heard-word **spelling construction**, **reading with grown-up help**, use of a **whole-word/whole-text reference**, and a **comprehension choice**. Question narration alone does not mean the passage was read aloud. Replaying after a first attempt still means reference support was used; reset must not relabel that same attempt as unsupported. An unsupported screen state is not a measured reading result. No recognition, microphone, speech/fluency score, automatic completion or mastery rule is introduced by the catalog.

Content checks cover the introduced inventory, answer position, solvable spellings and known distractors, case pairs, exact controlled dictionary/sound values, different event-order answers, targeted hints and cue references. Integration must separately verify real parent/course entry, explicit Check/Continue, undo/reset, muted/replay/error behavior, audio cleanup on learner/guide/lesson changes, keyboard and narrow-screen use, old start/progress preservation and learner isolation. The integration owner records actual test/browser/audio evidence in the playbook. Family listening, audible screen-reader and physical Android acceptance stay open until observed.

After this pilot, add further reviewed graphemes and independent print-first word applications, then more varied controlled text. Introduce irregular high-frequency spellings explicitly when needed. Expand meaningful conversation and sentence work alongside reading; do not make children wait for decoding to express richer ideas.

December16 private verification: all three activities passed actual synthetic browser flows, parent start/save/cancel/reload and sibling isolation, keyboard restoration,390px layout and mute/playback checks. All49 new cue lines ship in the six existing voices (294 new MP3s); the2,846-clip complete bank verifies with all2,552 prior records unchanged. Private8096 now serves the reviewed export after additive index-last promotion. Full evidence and remaining human/device checks are in `DELIVERY_PLAYBOOK.md`. This is ready for private family review, without a pronunciation, isolated-phoneme, independent-reading or full-curriculum acceptance claim.
