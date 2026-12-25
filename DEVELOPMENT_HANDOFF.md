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

**Status:** PR #9 merged into main. IndexedDB foundation and automated acceptance checks passed. The user opened the deployed PWA on Android and confirmed it was working.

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

**Module 03 — Backend & API: COMPLETE (automated acceptance passed)**

- PR #10 merged by squash as `c4299fc69e01f7b0e8cc424b4d7533c74f538af7`.
- Feature branch: `module-03-backend-api`.
- Passing latest CI: https://github.com/shaikirfan129/Ai-roleplay-bot/actions/runs/51691487644 (head `aee11e55b68b97c4ae0dbfed676592afbbc0bee0`).
- CI installed Chromium, passed syntax checks, and passed the complete Node test suite including the Module 01 browser navigation and Module 02 storage persistence acceptance tests.
- User confirmation of Android Chrome smoke test for this new merge is still pending; CI is headless Chromium, not a physical Android device.

- Plan and acceptance criteria: `docs/MODULE_03_PLAN.md`.
- Initial provider-independent Fetch client supports OpenRouter-compatible chat completions.
- API service is registered as `app.apiClient`; UI does not call it yet.
- Credentials are injected at request time only; this module does not persist keys.
- No automatic retries or paid model fallback.
- Automated acceptance passed. The API client is a transport foundation only; no production model request has been sent and no UI chat workflow consumes it yet.

**Next task: Module 04 — Account & API Activation.** Before starting, the user should smoke-test the updated deployed PWA on Android Chrome after the GitHub Pages deployment completes. Do not store API keys in Module 02 IndexedDB; design activation to inject credentials at runtime. Model Manager, Provider Manager and chat engines remain later modules.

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
