# Print-first word and picture practice

Original content authored December16, 2026, after the cumulative reading extension checkpoint `71a3067`. Scope: one example, three guided words and a five-word fresh form using already introduced letters. This is a meaning activity with optional references and adult help, not a speech assessment, proof of independent reading or a mastery gate. Root owns integration and records actual UI/audio/browser acceptance in the delivery playbook. The concurrent curriculum/writing proposal remains separate planning work.

## Teaching rationale and provenance

The [IES foundational reading guide](https://ies.ed.gov/ncee/wwc/PracticeGuide/21/i) connects letter/sound work, word reading/writing and meaningful connected text alongside language development. The [UFLI Foundations overview](https://ufli.education.ufl.edu/foundations/) describes review, explicit instruction and later word/text application. Primary pages were reviewed December16. Those principles inform this original application of taught links; the specific model, picture contrasts, three-plus-five format and deterministic blueprint are our product/content choices. Neither source validates this app or its outcomes. No external curriculum text, media or code is copied.

All targets are CVC words using the known eleven letters `m, a, s, t, p, i, n, o, c, d, g`, with short a/i/o and hard c/g. The task extends the earlier heard-word spelling activities by displaying print before optional whole-word reference playback and asking about meaning. Some words were practiced in earlier chapters; **fresh** means a target outside this activity's model/guided set and, where possible, outside the immediately previous fresh form. It does not mean globally unseen or demonstrated independent decoding.

## Model and practice contract

The sole authored source is [printFirstWords.json](../src/data/printFirstWords.json), with42 ordinary-text narration lines under `printword:`. A separate picture-description table supports accessible labels and adult picture familiarization. Descriptions do not repeat their exact target word, and are not a second narration table. The art owner supplies original SVGs without word/letter labels.

| Phase | Targets | Picture contrasts |
| --- | --- | --- |
| Example | map | Show one folded route sheet alongside the word and an explicit explanation; no automatic listening or answer event. |
| Guided | pig, pot, sad | pig/pin, dot/pot, sad/sit |
| Fresh short-a pool | cat, cap, mat, gap | cap/cat, cap/gap, map/mat, gap/cap |
| Fresh short-i pool | pin, dig, sit | pig/pin, dig/sit, sit/sad |
| Fresh short-o pool | mop, dot | mop/map, pot/dot |

Each practice word has exactly two distinct picture IDs, one authored answer, a whole-word reference, a specific hint and meaning feedback. The hints call attention to a useful letter feature or beginning/ending/middle contrast and the depicted meaning. Guided hints do not name fresh target words: pig uses its final descender and pot its initial descender, while fresh hints can compare their own practiced word pool. They may give direct support after being opened; support status must therefore remain explicit. Correct feedback describes the match rather than asserting that the app heard the child or established fluent reading. The optional ending invites an original sentence or acted meaning with a grown-up.

The picture contract has13 distinct IDs: map, pig, pot, sad, cat, cap, mat, gap, pin, dig, sit, mop, dot. In particular, gap shows separated blocks/open space/arrows; mop shows a handled cleaning head beside a puddle; mat shows a striped fringed floor covering; pot shows a plant container; pin shows a round-headed straight sewing tool. These semantic distinctions prevent changes in the art from silently changing an answer. A face illustrates sad in this picture while feedback acknowledges that people express feelings in different ways.

## Stable five-word blueprint

`selectFreshWords(previousIds = [])` fills **a, a, i, i, o**, with five distinct practice targets. For each position it prefers candidates not present in the caller's previous ID list, using authored pool order, then reuses an eligible candidate only if the pool cannot fill the quota otherwise. It is deterministic, has no randomness or time input, reads/writes no storage and returns detached round/choice copies. The caller stores a current form in memory and calls the selector only on an explicit new-form action; rerenders, retries and hints must not select another form.

The first form is **cat, cap, pin, dig, mop**. The next is **mat, gap, sit, pin, dot**. There are four a words, three i words and two o words, so a previous two-i form leaves only one unseen i target: one repeat is unavoidable and is disclosed in adult guidance. This is variation within a small authored pool, not adaptive placement, long-term spaced repetition or a promise that each new form is wholly unseen. Earlier scores/completions are not consulted or reinterpreted.

## Integration and evidence boundary

Root provides model → three guided rounds → five fresh checks with explicit select/Check/Next, changed/reset choices and revisitable help. Word references, hints, opened examples and incorrect checks mark the current fresh task as supported; resetting that word must not erase its support history. A successful check snapshots the help/retry evidence at that moment; opening help afterward must not be mislabeled as help before that match. Editing and rechecking capture the current history. A new form clears only its in-memory drafts/support. No response is automatically accepted by playing a reference or changing selection. Parent course entry remains revisitable with prior progress and profiles intact.

No completion event, schema change, speech/reading score, microphone or public release follows from this data. The new word references are whole words; no raw letters, letter names, IPA strings or added-vowel consonants are synthesized as isolated phonemes. Model weights and audio tooling stay out of the app. Root snapshots and verifies the current3,146-record bank before adding new cues, preserving existing identities and delivery settings; exact whole-word lines can reuse already packaged clip identities.

Content guards verify all13 controlled targets, phase isolation, answer/distractor IDs, precise vowel tags, the complete art-description table and canonical42-cue coverage. Selector guards exercise all36 valid previous forms, prove the fixed blueprint/minimum required repetition, and check deterministic behavior and mutation isolation. Actual entry, explicit progression, support retention, mute/error/playback cleanup, keyboard/phone presentation and sibling isolation remain integration/browser checks. Family listening, audible screen-reader and actual Android acceptance remain open until observed. This activity does not complete the remaining controlled-text, conversation or Writing work.

Content-owner verification: all six new data tests passed, including model/guided narration excluding every fresh target token, all36 prior-form combinations and detached selection copies. Repository TypeScript passed after the final hint edit. Narrated source frozen at42 cues/13 whole-word references: JSON SHA256 `3672f67cac6d913a8402870493b49b14300486e021ef67a676d3c1fdb7153767`; SHA256 of `JSON.stringify(lines)` is `f2d368a5741ee4f0ef84c4cf426cf31ee3a99f9908d1339ab476de0bef5289e3`. This is source/contract evidence, not a listening or browser result.

## Integration acceptance — December17, 2026

Browser verified and available at the private8096 review origin. The actual synthetic model/guided/fresh/alternate-set, help timing/retry, muted, keyboard, profile isolation and13-art phone checks passed. All six model narration routes matched their intended distinct bundled MP3 hashes. Full362 tests/48 suites, TypeScript,6 catalog guards, complete decoded/hash bank and clean runner export passed. Complete bank:3,398 guide/cue entries/3,350 unique MP3s;204 new files plus48 aliases preserved every old record. The served private index and three scripts exactly match the reviewed export. See DELIVERY_PLAYBOOK.md for detailed receipts and scope. No public release, family pronunciation, audible screen-reader or actual Android acceptance is claimed. Varied controlled text, richer conversation and the separate planning-only Writing proposal remain unfinished.
