# RoleForge — Current Development Handoff

**Purpose:** This is a compact checkpoint for resuming work in a new ChatGPT conversation. It records only the current project state and the next task. It intentionally does not include the full future roadmap or unrelated future-module specifications.

**Repository:** https://github.com/shaikirfan129/Ai-roleplay-bot  
**Live app:** https://shaikirfan129.github.io/Ai-roleplay-bot/  
**Last checkpoint:** 2026-12-25

## Instructions for the next chat

When this file is provided to a new ChatGPT conversation:

1. Read this handoff before proposing or changing code.
2. Check the live GitHub repository, current PR #9, its latest branch commit, and GitHub Actions. GitHub's current state overrides any stale details in this file.
3. Continue only the next task described below. Do not restart completed work or begin later modules.
4. Inspect the actual source files on the active branch before editing.
5. Preserve the working Module 01 UI and follow the existing modular architecture.
6. Run the available checks and update this handoff with verified results.
7. Do not claim browser testing, merge, deployment, or completion unless actually verified.

## Project context

RoleForge is a standalone, mobile-first AI chat and roleplay PWA. It is browser-first, built with native HTML, CSS and JavaScript ES modules, with Android packaging planned later. Keep solutions simple, modular, and preferably free/open source.

RoleForge is separate from StoryForge and AURA.

### Completed work to preserve

**Module 01 — UI System: COMPLETE**

- Merged into `main` in PR #8.
- Deployed to GitHub Pages and visually checked by the user on an Android phone.
- Home screen with animated plasma sphere.
- Five bottom navigation destinations: Home, Characters, Current Chats, Group Chat, Settings.
- Chat and guided roleplay setup UI, character profile drawer, and Visual/Behaviour/Lore CRF plus Images tabs.
- Several destinations and the AI chat are still UI prototypes/placeholders; do not describe their underlying engines as operational.

## Current work — Module 02: Storage System

**Status at this checkpoint:** Storage foundation implemented on a feature branch. PR #9 is open. Its recorded CI run passed, but real-browser persistence acceptance tests have not yet been completed. Module 02 is NOT complete and must not be marked complete yet.

- Branch: `module-02-storage-system`
- PR: https://github.com/shaikirfan129/Ai-roleplay-bot/pull/9
- Recorded CI run: https://github.com/shaikirfan129/Ai-roleplay-bot/actions/runs/51685612913
- Feature branch files to inspect: `src/storage/`, `src/core/app.js`, `src/core/config.js`, `package.json`, `service-worker.js`, `tests/storage.test.js`.

### Implemented foundation

- IndexedDB database: `roleforge-local`, schema version 1.
- Object stores: `characters`, `conversations`, `assets`, `settings`, `meta`.
- Basic record validation and schema versioning for character and conversation records.
- Asset Blob/file storage with metadata.
- Settings get/set/list/delete API.
- Storage module initialized before UI and exposed through `app.storage`.
- Service-worker cache updated to include storage files.
- Automated validation and unavailable-IndexedDB tests added.

### Scope limits

- Browser-local persistence only; no cloud sync or backend.
- UI has not yet been wired to persist characters, chats, or images.
- Do not store API keys, passwords, tokens, or secrets in this database.
- Data may be lost if browser/site data is cleared and is not automatically shared across devices.

## The only next task: finish Module 02 verification

Work through these steps in order:

1. Inspect the latest PR #9 branch and CI state. Confirm whether the PR head has changed since this handoff was written.
2. Review the IndexedDB implementation for transaction handling, schema creation/upgrades, error paths, and record validation. Fix issues found.
3. Test character CRUD: create, read, update, list and delete.
4. Test conversation CRUD: create, read, update, list and delete.
5. Test settings persistence across reloads.
6. Test image/file Blob save and read round-trip, metadata, and deletion.
7. Verify records survive a real browser page reload.
8. Verify unavailable/blocked IndexedDB produces a clear error and does not pretend data was saved.
9. Smoke-test the existing Module 01 screens and navigation in a real browser, preferably Android Chrome.
10. Run `npm run check` and `npm test`; fix failures.
11. Update this document and `PROJECT_STATUS.md` with actual results.
12. Only after acceptance checks pass, merge PR #9, wait for deployment, and smoke-test the deployed app.
13. Mark Module 02 complete only after those steps are verified.

### Module 02 acceptance checklist

- [ ] IndexedDB opens and all five stores are present.
- [ ] Character CRUD passes.
- [ ] Conversation CRUD passes.
- [ ] Settings persist after reload.
- [ ] Asset Blob round-trip and deletion pass.
- [ ] Invalid records are rejected with clear errors.
- [ ] Data survives a browser reload.
- [ ] Unavailable/blocked storage reports an error.
- [ ] Module 01 UI and navigation still work.
- [ ] `npm run check` passes.
- [ ] `npm test` passes.
- [ ] Android browser smoke test passes.
- [ ] PR is merged and deployment is verified.
- [ ] Documentation is updated to reflect verified completion.

## Development rules

- Preserve working code and the Module 01 UI.
- Keep modules independent with clear interfaces.
- Do not rewrite or remove working code unnecessarily.
- Test replacements before moving legacy code.
- Update the service-worker cache version when cached app-shell files change.
- Never commit secrets or credentials.
- Use the feature branch and PR workflow; do not merge before checks pass.
- Keep this handoff focused on the current checkpoint and next task only.

## Local checks

Node.js 20+ is expected.

```sh
npm test
npm run check
python -m http.server 4173
```

Open http://localhost:4173 for local browser testing.
