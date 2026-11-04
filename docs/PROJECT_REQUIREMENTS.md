# Kids Learning App — Project Requirements

## Purpose
Private, playful, voice-first learning app for the family's children (initially ages 2 and 5), with age-appropriate experiences through age 9. Start with Android; consider iPad/iOS later. Offline-first, native-feeling, no public website or cloud backend required for MVP.

## Learning modules
- **English:** General American English pronunciation models (not race-based); vocabulary, nouns, verbs, adjectives, sentence flow, silent letters, phonics, short stories, listen-and-repeat exercises. Encourage confidence and never shame a home accent.
- **Math:** Counting, number recognition, shapes, patterns, simple addition/subtraction, progressing by age and demonstrated readiness.
- **Daily learning tracker:** Separate child profiles, completed activities, revision prompts, streaks/progress without pressure.
- **Weekly playful recap:** Short quizzes/games for English and math, with optional parent-approved rewards.
- **Parent dashboard:** Review progress, choose lessons, set rewards, manage/delete recordings and profiles, leave voice feedback (speech-to-text locally if supported; otherwise save voice notes).

## Interaction and design
- Voice-led instructions with big picture buttons and minimal reading requirements.
- Friendly animated guides inspired by the warmth of favorite characters (Daniel Tiger / Doraemon), but **original character designs, names and voices**, not copies.
- Scripted stories and lessons first; no unsupervised open-ended chatbot in MVP.
- Children can record a word/phrase and play it alongside the reference pronunciation.
- Pronunciation feedback may be added after validating an offline speech engine for children's voices; do not claim precise accent matching or penalize dialect differences.
- Modern, polished, colorful, responsive and accessible UI with short sessions and positive feedback.

## Safety and privacy
- Content strictly appropriate for ages 2–9, with separate experiences for younger children.
- No advertising, external links, social feeds, public sharing, purchases, or open internet access from child mode.
- No personal data requested from children; avoid collecting names or identifiers unnecessarily.
- Store child profiles and recordings locally; provide parent-controlled deletion. Require parental consent before any recording or cloud processing.
- No external AI services by default. If introduced later, require parent opt-in, strict topic/content boundaries, and privacy review.
- Rewards are parent-defined; avoid coercive mechanics or food as the default reward.

## MVP scope
1. Android prototype with two local child profiles and an original animated guide.
2. English listen-and-repeat (10 words and 5 phrases), with local reference audio and recording/playback.
3. Math counting and number matching (1–10) with spoken instructions.
4. Local progress tracker and parent view.
5. One scripted story and one weekly mini-quiz.

## Architecture direction
- Consider Flutter for a single Android-first codebase that can later target iOS, or Kotlin/Jetpack Compose for Android-only. Decide at implementation time.
- Local data storage (e.g., SQLite); bundled lesson JSON/audio; offline text-to-speech where suitable.
- Device audio recording; permissions only when needed; optional on-device speech recognition after testing.
- No server/backend or AI harness required for the MVP. Optional future skills/modules can be added independently.

## Open decisions
- Choose Flutter vs Kotlin; select original character artwork and voices; define reward types; test offline TTS/ASR on target devices; decide age-specific curricula and parental PIN.

## Build checkpoints
- First demo: welcome screen, select profile, character-guided English word playback, record/replay, simple counting game.
- Next: progress persistence, weekly recap, parent dashboard, story playback, optional pronunciation assessment.
