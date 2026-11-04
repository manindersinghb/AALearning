# Six-priority development pass

Requested by the user on 4 November 2026: complete all six priorities, continue testing in the local browser, and defer device testing and hosted services.

Completion criteria for this pass:

1. [x] Three visible learning paths: ages 2–3, 4–6 and 7–9; age-relevant lessons and sensible recommendations while parents can select appropriate content.
2. [x] Themed vocabulary and practical phrases, phonics, nouns/verbs/adjectives, silent letters, grammar, word use and sentence building. New authored narration uses Michael/Heart and is bundled locally.
3. [x] Playable shapes, patterns, comparisons, addition and subtraction alongside counting, with short sessions, gentle retries and accessible visual choices.
4. [x] Multiple narrated stories with comprehension questions, varied recap questions restricted to the learner's explored content, and revision suggestions.
5. [x] Parent lesson priorities, a local seven-day learning summary, and local feedback notes with deletion. All new per-child state participates in profile deletion and migration.
6. [x] Complete Chase artwork, add guide reactions and consistent activity feedback, respect reduced motion, and finish desktop/narrow-browser review.

Each item requires working UI, persistence where applicable, meaningful behavior/content checks, and browser review. Technical audio checks do not establish pronunciation quality. Authenticated parent forms receive component coverage; the parent chooses their own private PIN for manual browser review.

Physical Android/standalone APK validation and cloud sync remain deferred. On 4 November 2026 the user authorized the first v1.0.0 browser release, GitHub main and Vercel hosting; see RELEASE_V1.md and DEPLOYMENT.md. No open-ended child chatbot or automated speech/accent score is included.

## Completed scope and evidence

The first expanded collection contains 36 activities: 18 English, 12 math, five stories and one varied recap. There are 28 individual words and eight practical phrases, plus 17 story pages. The 30 added lessons and three visible paths implement the six priorities without claiming an exhaustive curriculum.

Validation: TypeScript, 58 tests across 12 suites, web export, Android Hermes/assets export, and 556 audio-file checks pass. Browser checks covered age-path rendering, vocabulary completion, shape retries/completion, refresh persistence, story-page playback and listening reactions, at desktop and 390-pixel widths. New parent planning/notes, sentence building, complete stories and mixed recap flows have component coverage. The parent’s own PIN remains private for manual authenticated review. Individual pronunciation and real-device checks are still review tasks, not completed speech assessment.

Chase artwork was generated with the built-in ImageGen tool. The final asset and exact prompt are assets/images/guide-chase.png and assets/images/guide-chase.prompt.txt. User-facing browser screenshot: docs/previews/expanded-curriculum-browser.png.
