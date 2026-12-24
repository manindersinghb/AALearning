# Check, plan and repair

Original bounded conversation unit authored 24 December 2026 under the current recurring development authority. Source and focused content checks belong to this slice; integration and private acceptance belong to the root owner. The existing Ask, clarify and explain unit remains independently revisitable. No public release is authorized by this document.

## Purpose and provenance

The next practical-conversation application asks a learner to notice a missing identifying detail, state a two-step plan in an explicitly requested order and clear up a partner's misunderstanding of their own message. It extends the separate oral-language strand in [the curriculum direction](ENGLISH_CURRICULUM_REDESIGN.md). The reviewed clarification objectives are [SL.1.1.c](https://www.thecorestandards.org/ELA-Literacy/SL/1/1/c/) and [SL.1.3](https://www.thecorestandards.org/ELA-Literacy/SL/1/3/); the bounded implementation contract records that review. All scenes, cards, dialogue and support text here are original AA Learning content. The activity does not reproduce a curriculum sequence or claim measured standards mastery.

This is adult-supported oral-language and sentence practice, not a controlled decoding passage. A grown-up can read every card and act both roles regardless of the child's reading chapter. Pretend with paper or pictures; the lesson asks for no real climbing, shelf-reaching, tool or vehicle handling. Asking to stop or get help remains appropriate when a direction is unclear or unsafe. Repair means clarifying a message, never a bad child or a compulsory apology.

## Bounded sequence and meanings

The three roles are **check → plan → repair**, shown as Ask a useful question, Tell the plan and Clear up a mix-up. A separate envelope model presents three prompt/reply pairs. The first prompt asks which envelope is intended; the second supplies the blue-envelope answer before modeling the heart-in-envelope and envelope-beside-card steps. The last prompt names the partner's red-envelope misunderstanding and models I meant the blue envelope, not the red one. The model uses different objects and complete replies from every child task.

| Scene | Missing detail | Answer supplied before planning | Requested first step | Requested second step | Intended / misunderstood |
| --- | --- | --- | --- | --- | --- |
| Green box, guided | Green or yellow box | Green box | Put the card in the green box. | Put the box on the mat. | Green box / yellow box |
| Small folder, fresh | Small or large folder | Small folder | Put the picture in the small folder. | Put the folder beside the book. | Small folder / large folder |
| Striped tray, fresh | Striped or plain tray | Striped tray | Put the paper star on the striped tray. | Put the tray beside the picture. | Striped tray / plain tray |

Each initial context names both alternatives and the two requested steps without revealing which alternative the grown-up intends. The check prompt asks for the missing detail rather than a guess. Two useful questions are accepted: Which box/folder/tray should I use? and Do you mean the intended object or the other object? The latter asks between possibilities; it does not assert a choice. A repeat request can help unclear hearing while leaving an identifying detail unresolved.

The plan prompt explicitly supplies the grown-up's answer, then asks for the same two steps. Four accepted forms combine First, I will or First, I'll with Then I will or Then I'll. Each complete action supplies its own sentence period, so there is no extra punctuation card or doubled ending. The four forms each use four cards. A reversed plan may be grammatical while changing the explicitly requested sequence; support says that directly rather than judging all other English.

The repair prompt explicitly states the partner's misunderstanding and the intended object. Both I mean and I meant are accepted with the same four-card contrast: intended full noun phrase, not, misunderstood full noun phrase. Omitting not or reversing that relation changes the message and must fail the authored written task. Please is optional, not a test of kindness. Every turn has a mixed card inventory with a clearly unrelated distractor. Fresh means two other authored situations, not an adaptive test, unseen language or evidence of independent ability.

## Content and evidence boundaries

[conversationRepair.json](../src/data/conversationRepair.json) is the sole authored visible-text and narration source. [The typed wrapper](../src/data/conversationRepair.ts) uses the shared ConversationPracticeLesson schema, validates its three roles and exports conversationRepair and conversationRepairLines(). Line callers receive copied records so they cannot change canonical narration through a returned line. The shared sentence/check functions remain unchanged.

Exactly **38** ordinary-text talk2: cues cover intro/ending (2), three model prompt/reply pairs (6), three scene contexts (3), and prompt/hint/explanation for nine tasks (27). No cue is orphaned. No isolated phoneme input, SSML, performer imitation, microphone, recognition, score, completion event, state migration or age-only placement is added here. Root must freeze the six-guide maximum of 228 new bindings while preserving all 5,042 earlier records, their settings, scripts and hashes. This content slice generates no audio.

Written phrase arrangements concern only the authored task. They do not establish that a child spoke, understood independently or used fluent English. A grown-up may listen to voluntary original speech; the cards remain available. General American models coexist with respect for home accents and dialects. The ending invites a new pretend situation and the child's own words without pressure.

## Acceptance and remaining checks

Content-source checks passed on 24 December 2026: **8 tests / 1 suite** using the existing local Jest installation, with no installation or audio/build/browser work. The checks cover sequence and stable identities, the independent envelope model, ambiguity-to-answer timing, all 24 scene-grounded accepted replies, semantic exclusions and immutable order checking, all 38 canonical copied cue records, fresh-scene separation and honest adult/safety/pragmatic coaching. The independent catalog owner reviewed the final exact contexts, prompts and support against separate scenario truths and requested no wording changes; its strict schema/malformed-input guards remain separate evidence.

The final narration is frozen at **38 unique cues**. JSON file SHA256: `6a37e6bdf39623349dd3d00d5136bdb2af28ef976c25e6a7d578280a2ef35211`. SHA256 of `JSON.stringify(conversationRepairLines())`: `88b871460034322609dd48e6b69c4bfebf1dcf9a9f1ec0836a5398d2f08bc10b`. The line-array hash was independently constructed from the JSON in the wrapper's canonical order. These hashes identify authored text, not rendered audio or a spoken outcome. Changes to these strings must reconcile the catalog and repeat affected checks before generation.

Root still owns integration, all required regression/TypeScript checks, six-guide generation and complete old/new bank verification, boundary-checked runner export, actual isolated browser entry/support/fresh modes, parent save/cancel/reload and independent starts, wrong/help/reset/edit/relock behavior, replay/pause/mute/error/cleanup, guide and learner isolation, keyboard/phone checks and exact private served output. Existing family tabs and storage remain untouched. Human listening/pronunciation, audible screen-reader, native/device/microphone/offline/backup/transfer/recognition gates remain open. This unit does not complete the entire curriculum or the separate planning-only Writing strand.

## Historical source checkpoint: 24 December 2026 UTC

Root source acceptance passed 678tests/66suites, TypeScript,100 Python tests/13catalog suites and workspace-boundary checks. This includes both parent styles/save/cancel, new real app entry with explicit3turn checks, sibling reading5 isolation and unchanged progress. New8 data and29 behavior cases passed; independent12guards rejected1,217 malformed/semantic cases. Frozen JSONSHA256 `6a37e6bdf39623349dd3d00d5136bdb2af28ef976c25e6a7d578280a2ef35211`;38-line array `88b871460034322609dd48e6b69c4bfebf1dcf9a9f1ec0836a5398d2f08bc10b`. Receipts/logs: .cache/talk2-source-checks.json and related source/Python logs.

One bounded offline pipeline now owns generation (maximum228), old/new preservation, complete-bank decoded verification, postbankTS/15audio checks, project-runner export `dist/qa-six-voices-talk2-dec24` and release validation. Baseline5,042 bindings/4,952MP3/150,279,840bytes. Reconcile .cache/talk2-phase.json and talk2-running.json/PID18172/exec7694; do not start another generator. The accepted reading5 preview is unchanged.

**At that source checkpoint, not ready to test yet:** independent all-metadata/hash/export audit, actual isolated browser/parent/phone/support/profile acceptance, six actual guide routes, additive private promotion/served checks and focused local checkpoint remain. Human listening/audible screen-reader/native gates above stay open; speech pilot disabled, physical testing deferred, no Supabase or public main/Vercel change. Active four-hour job, same target/prompt and standing authorizations are unchanged.

## Interrupted generation recovery: 24 December 2026 UTC

Original PID18172/exec7694 was absent; its log ended mid-Doraemon with no final bank/index/export. All frozen source and prior5,042-entry bank remained unchanged. A guarded cached resume validates133 existing new identities and renders at most95 missing identities; the original log/hash and complete cached metadata are preserved in .cache/tts/talk2-resume1-cache.json. Resume log: .cache/tts/talk2-generation-resume1.log. Completed source678tests/100Python checks are reused. After generation, the pipeline verifies all133 cached MP3/metadata unchanged before decoded/full-bank/postbank/export stages. New PID/session are in talk2-running.json. Browser/private acceptance remains pending; no readiness or public release claimed.

## Accepted private browser checkpoint: 24 December 2026 UTC

**Verified and ready for private review:** Check, plan and repair adds a missing-detail question, an ordered First/Then plan and a clear I mean/I meant correction. Three model turns, guided paper-box practice and fresh folder/tray conversations remain parent-selected, revisitable and adult-supported. Phrase-card checks describe written choices, not speech, fluency or independent reading. Current V2 units remain private; no public release is inferred.

- Source:678tests/66suites, TypeScript,100Python tests/13catalog suites; new8data,29behavior,12guards/1,217 malformed cases,2parent-mode and2real-entry cases. PostbankTypeScript/15audio checks passed. Frozen38-cue JSON 6a37e6bdf39623349dd3d00d5136bdb2af28ef976c25e6a7d578280a2ef35211; line-array 88b871460034322609dd48e6b69c4bfebf1dcf9a9f1ec0836a5398d2f08bc10b. No later application-source change.

- Narration:228 newbindings/228 newMP3/10242600bytes; complete5,270bindings/5180MP3/160522440bytes. All5,042 earlier records/settings/scripts retained. Interrupted18172/7694 was reconciled without a surviving job; cached resume22548/47964 preserved133 valid clips/metadata and rendered only95 missing identities. Original log remains intact. Full-bank decoded verification rendered0; independent complete hash/metadata/identity/aliases/generated-table/export and710legacyWAV audit passed. Never restart these closed jobs.

- Runner export dist/qa-six-voices-talk2-dec24: 5925files/348.64MiB, 5180MP3+710WAV, zero weights. Actual isolated8099 checks and limits are recorded in talk2-dec24-browser.json. Six actual new cue routes matched distinct intended hashes/bytes/audio-MIME, with206range evidence. Human listening and audible screen-reader quality remain separate from these checks.

- Private8096 received231 additive files/index last. Exact served index/3scripts/6newclips match candidate; indexSHA256 ca33c8a541b6619bef101af3aaad3f09b4e2f485c0de7ff4cd15b9731b578937. No family tab/storage accessed or refreshed. QA settings/tab/server cleanup is recorded in final receipts. No GitHub-main push, Vercel, Supabase or Android change.

Receipts: .cache/talk2-phase.json, talk2-running.json, talk2-independent-audio.json, talk2-dec24-{browser,browser-audio,private-audio,preview,served-checks}.json, .cache/tts/talk2-audio-evidence.json and talk2-resume1-evidence.json. Preserve Writing spec/exact unstaged tail, requirements/history, root drafts and unchanged four-hour job/authorizations. Human listening/pronunciation, audible screen-reader and real microphone/native/APK/offline/backup/transfer/recognition gates remain open; speech pilot disabled and physical testing deferred.
