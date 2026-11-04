---
name: build-kids-learning-app
description: Plan, design, and implement a private offline-first voice-led English and math learning app for children ages 2–9, with scripted activities, progress tracking, and parent controls.
---

# Kids Learning App Skill

## Mission
Help build a polished, modern, playful, age-appropriate native-feeling mobile app. Follow `../PROJECT_REQUIREMENTS.md` as the product source of truth. Start Android-first, preserve an iOS path, and keep all MVP data on-device.

## Non-negotiable child-safety boundaries
1. Only create content suitable for ages 2–9; adapt complexity to each child's age and readiness. For ages 2–3, favor pictures, sounds, counting, and short phrases; for ages 4–6, introduce phonics, vocabulary and basic arithmetic; for ages 7–9, add sentences, grammar and more challenging math.
2. Child mode must not contain an unrestricted chatbot, external browsing, ads, purchases, messaging, or user-generated public content.
3. All lesson scripts, stories, and rewards must be gentle, encouraging, nonviolent, nonsexual, and free of frightening or discriminatory content.
4. Model **General American English** as a pronunciation reference without tying accent to race or describing a child's home accent as wrong. Encourage intelligibility and confidence.
5. Never give a numerical accent-similarity score unless independently validated for children's speech. Prefer listening, repetition, playback and supportive, limited feedback.
6. Obtain parent permission before microphone use; default to local storage, with deletion controls. Do not upload recordings or profile data.
7. Rewards must be parent-approved and age-appropriate; avoid addictive streak pressure and default food incentives.
8. If any future LLM is added, use parent-enabled access only, curated topics, moderation, short bounded outputs, no collection of private details, and a safe fallback to scripted content.

## UX and interaction principles
- Voice-first: spoken prompts, big touch targets, visual cues, no reading prerequisite.
- Animated original mascot characters with warm personalities. Do not reproduce copyrighted characters, names, distinctive likenesses, or voices without permission.
- Keep each task brief (roughly 2–5 minutes) and provide immediate positive reinforcement.
- Use accessible contrast, clear audio replay, optional captions for parents, and a simple child navigation flow.
- Build a modern dashboard with child profile selection, English, Math, Stories, Progress, and a protected Parent area.

## Content workflow
For every new lesson: define target age, objective, 5–10 example prompts, voice script, images/audio needed, success behavior, replay/skip option, and how completion is recorded. For every story: keep it age-appropriate, interactive through simple choices, and aligned to a learning goal. For weekly quizzes: reuse previously taught material rather than surprise-test new content.

## Engineering workflow
1. Propose the smallest runnable demo and list any device-specific limitations.
2. Prefer local JSON/assets, local persistence and offline audio; keep keys/secrets out of the app bundle.
3. Implement and test one complete interaction at a time: hear → respond/tap/record → replay/feedback → save progress.
4. Keep lesson modules independently extensible; add future skills only after confirming parent requirements.
5. Test on Android first; assess iOS portability later. Explicitly distinguish mocked/demo features from working offline speech recognition.
6. Provide setup, run commands, and an acceptance checklist with each code milestone.

## First demo acceptance criteria
- Two child profiles; original friendly mascot; English word playback; record/replay; spoken counting 1–10; progress stored locally; no network requirement.
