# RoleForge — Current Development Handoff

**Purpose:** Compact checkpoint for resuming development in a new ChatGPT conversation. It records verified project state and the next task.

**Repository:** https://github.com/shaikirfan129/Ai-roleplay-bot  
**Live app:** https://shaikirfan129.github.io/Ai-roleplay-bot/  
**Last checkpoint:** 2026-12-25

## Instructions for the next chat

1. Read this handoff before proposing or changing code.
2. Check the live repository, GitHub Actions and deployed app; current GitHub state overrides stale details here.
3. Continue only the next task below. Do not restart completed modules or begin later modules early.
4. Inspect actual source files before editing.
5. Preserve the working Module 01 UI and modular architecture.
6. Do not claim Android-device testing or deployment verification unless actually performed.
7. Keep this handoff updated with verified results.

## Project context

RoleForge is a standalone, mobile-first AI chat and roleplay PWA built with native HTML, CSS and JavaScript ES modules. Android packaging is planned later. Keep solutions modular, simple, and preferably free/open source. RoleForge is separate from StoryForge and AURA.

## Completed work to preserve

### Module 01 — UI System: COMPLETE

- Merged into main in PR #8.
- Deployed to GitHub Pages and visually checked by the user on Android.
- Home screen, animated plasma sphere, five navigation destinations, chat and guided roleplay setup UI, character profile drawer, and Visual/Behaviour/Lore CRF plus Images tabs.
- Some destinations and AI chat remain UI prototypes/placeholders; do not describe their underlying engines as operational.

### Module 02 — Storage System: IMPLEMENTED AND AUTOMATED ACCEPTANCE PASSED

**Status:** PR #9 merged into main. IndexedDB foundation and automated acceptance checks passed. Android Chrome device smoke test and post-merge deployment verification remain outstanding; do not claim those were completed.

- PR: https://github.com/shaikirfan129/Ai-roleplay-bot/pull/9
- Squash merge commit: `eb2e684b06c0159ffd9f84a6fbd7addd90e1083f`
- Feature branch: `module-02-storage-system`
- Passing CI run: https://github.com/shaikirfan129/Ai-roleplay-bot/actions/runs/51687464217
- CI head SHA: `3b470a143450ffd507f543a02e60c516c5bc69d7`

#### Implemented

- IndexedDB database `roleforge-local`, schema version 1.
- Object stores: `characters`, `conversations`, `assets`, `settings`, `meta`.
- Schema-versioned character and conversation records with validation.
- Character and conversation save/get/list/delete APIs.
- Settings get/set/list/delete APIs.
- Asset Blob/File storage with metadata and related-record references.
- Storage module initialized before UI and exposed as `app.storage`.
- Service-worker app-shell cache updated to v7.
- App version set to 0.4.0.

#### Acceptance evidence

The passing GitHub Actions run completed all steps: temporary IndexedDB/Playwright dependency installation, Chromium installation, JavaScript syntax checks and Node test suite.

Automated tests cover:
- Character and conversation CRUD and validation.
- Settings create/update/list/delete and persistence after closing/reopening IndexedDB.
- Blob bytes and metadata round-trip and deletion.
- Clear failure when IndexedDB is unavailable.
- Real Chromium UI navigation across Home, Characters, Current Chats, Group Chat and Settings, with no page errors.
- Real Chromium IndexedDB character/conversation/settings/Blob persistence across a page reload.

#### Scope limits

- This is browser-local persistence, not cloud sync or a secure secret vault.
- UI workflows are not yet wired to persist characters, chats or image uploads.
- Never store API keys, passwords, tokens or other secrets in this database.
- Data is not automatically shared across devices and may be lost if site data is cleared.
- CI used headless Chromium; it is not an Android Chrome device test.

## Next task

**Module 03 — Backend & API** is the next planned module, but first perform the remaining Module 02 post-merge checks:

1. Verify the GitHub Pages deployment resulting from the merge and smoke-test the deployed app.
2. Open the deployed app in Android Chrome and verify the existing screens/navigation and basic storage initialization.
3. Record those results here and in `PROJECT_STATUS.md`.
4. Do not wire UI workflows to storage unless that work is explicitly scoped to the next module/approved task.

After those checks, begin Module 03 — Backend & API according to the official roadmap. Do not treat planned work as complete.

## Development rules

- Preserve working code and the Module 01 UI.
- Keep modules independent with clear, small interfaces.
- Do not rewrite or remove working code unnecessarily.
- Test replacements before moving legacy code.
- Update the service-worker cache version when cached app-shell files change.
- Never commit secrets or credentials.
- Use feature branches and PRs; require acceptance checks before merging.
- Keep this handoff focused on current state and the next task.

## Local checks

Node.js 20+ is expected.

```sh
npm test
npm run check
python -m http.server 4173
```

Open http://localhost:4173 for local browser testing.
