# GitHub and Vercel release

The user authorized v1, GitHub main and Vercel deployment on 4 November 2026. Target repository: https://github.com/manindersinghb/AALearning.git. Preserve existing remote history and visibility. Do not force-push, change live Supabase or register a hosted Site.

## Build configuration

Use Node.js 24.x and the committed package-lock.json. Repository-root vercel.json sets:

- Install: npm ci
- Build: npm run build:web && npm run release:check
- Output: dist/web
- Framework preset: Other (null)
- SPA rewrites as documented by Expo for single output.

No environment variables or speech credentials are required. The project runner keeps development caches inside the checkout. Web and Android output have separate directories; publish only dist/web.

## Verify and publish

1. Inspect the GitHub repository and existing branches/history. Integrate existing commits before pushing; never replace remote history.
2. Run npm run guardrails, npm run typecheck, npm test, npm run build:web and npm run release:check. Review the staged file list: no caches, models, credentials, recordings or private browser data.
3. Commit reviewed source on main and push without force. Tag the verified release v1.0.0 without moving an existing tag.
4. Import the repository in the user's chosen Vercel account/team, or connect the existing project. Set the production branch to main and preserve existing audience/access protections. Deploy the verified commit.
5. Confirm deployment success and served commit. Check the returned HTTPS URL, guide audio, activity completion and refresh persistence using generic data. Do not change the user's private learner data or PIN.
6. Record the actual commit and deployment URL only after success. Future main pushes can trigger Vercel builds with Git integration. GitHub verification runs independently; it does not itself gate Vercel publication without separately configured rules.

Use Git integration for the first deployment: source includes over 100 MB of narration. Vercel documents a 100 MB Hobby CLI source-upload limit. Do not upload the entire local checkout or .cache/tts.

## Rollback and local data

Vercel can promote a previous successful deployment. Revert source through a new commit rather than rewriting main. Do not revert to an app that cannot read schema-3 data without a migration plan. Hosting rollback does not restore or erase browser IndexedDB.

Localhost and the hosted site use different storage origins. Profiles, progress and recordings do not migrate automatically. No cloud backup exists in v1.

## References

- [Expo web publishing and Vercel SPA configuration](https://docs.expo.dev/guides/publishing-websites/)
- [Vercel configuration](https://vercel.com/docs/project-configuration)
- [Vercel Node.js versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions)
- [Vercel upload limits](https://vercel.com/docs/limits)
