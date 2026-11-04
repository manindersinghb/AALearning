# AA Learning v1.0.0

Release baseline: 4 November 2026. This is the first browser release for family testing. It does not certify a standalone Android release.

## Included

- Three age paths: 2–3, 4–6 and 7–9, with 36 short activities.
- English vocabulary/phrases, phonics, grammar, word use and sentence building; counting, shapes, patterns, comparison and arithmetic; five stories and practiced-content recaps.
- Six selectable animated guides. Male guides use Michael and female guides use Heart, speed 0.82, pack kokoro-334d8d91cff9ea14.
- Local learner profiles, independent progress, parent PIN gate, consent before recording, replay/deletion, parent plans, seven-day summaries, feedback notes and optional family moments.
- Browser IndexedDB and native SQLite storage. No child uploads, analytics, ads, purchases or unrestricted AI.

## Evidence and limits

The feature baseline passed 58 tests across 12 suites, TypeScript, web export, Android JavaScript/assets export and technical checks of 556 audio clips. Browser checks covered desktop and 390-pixel layouts, lesson completion/retries, refresh persistence and story playback. Parent forms and the full story/sentence/recap flows have component coverage. See VERIFICATION.md for details; export success is not a physical-device result.

The release adds matching package/app versions, a dedicated dist/web output, release-output checks, a GitHub verification workflow and Vercel configuration. The release-output check excludes models, native output, databases, source maps and private development directories from the hosted files.

## Remaining review

1. Family listening review of individual words, phrases and story narration. Technical checks do not establish naturalness or pronunciation accuracy.
2. User browser review of parent PIN, consent, microphone denial, record/replay/delete and saved profiles. Keep the PIN private.
3. Physical Samsung/Android validation and an installed build: permission denial, audio routing, background stop, safe areas, accessibility and airplane-mode cold starts. Deferred by the user.

## Next enhancements

Prioritize smaller audio downloads and measured first-load performance, then parent-controlled backup/import of local progress and recordings, followed by more content in each age path. Consider an installable offline web experience after storage/update behavior is tested. Optional Supabase family accounts and synchronization remain a later opt-in milestone; recordings remain local.

The current audio pack is 142.71 MiB. Clips are loaded on demand, but total assets affect hosting bandwidth and offline packaging. Public-site usage and Android hardware behavior have not been measured.

## Hosting behavior

The web release serves static application files over HTTPS. Each browser starts its own local data. Moving from localhost to a Vercel origin does not copy profiles, progress or recordings; private browsing or clearing site data can remove them. The PIN is a local child deterrent, not account authentication or account recovery. No service worker guarantees an offline web cold start.

Publication needs the user's exact GitHub repository and Vercel destination plus authenticated access. Until verified success is recorded, prepared configuration does not mean the application is deployed. See DEPLOYMENT.md.
