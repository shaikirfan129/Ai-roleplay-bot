# RoleForge — Development Handoff & Restart Guide

Last verified: 2026-12-25 (UTC)
Repository: https://github.com/shaikirfan129/Ai-roleplay-bot
Default branch: `main`

> **Purpose:** This is the durable handoff document for continuing RoleForge work in a fresh ChatGPT conversation. If a new chat receives this repository link, it should read this document first, inspect the live GitHub state, and continue from the recorded checkpoint rather than restarting, guessing, or duplicating work.

## 1. Start here in a new chat

Give the assistant this repository URL:

`https://github.com/shaikirfan129/Ai-roleplay-bot`

Then ask it to continue RoleForge using `DEVELOPMENT_HANDOFF.md`.

The assistant continuing the project must:

1. Read this file, `PROJECT_STATUS.md`, `README.md`, and the latest `CHANGELOG.md`.
2. Inspect the current `main` branch, open pull requests, and latest GitHub Actions runs. GitHub state is authoritative if it differs from this snapshot.
3. For the active module, inspect the actual branch files and compare them with `main` before making changes.
4. Continue from the first unfinished acceptance criterion. Do not recreate completed modules or overwrite work already in progress.
5. Preserve the approved Module 01 UI and all working behavior.
6. Keep work modular, test changes, update this handoff and project status, and use a pull request before merging.
7. Never mark a module complete merely because code exists. Completion requires tests and the module's acceptance checks to pass.
8. Never claim a deployment or browser test succeeded unless it was actually checked.

## 2. Project identity and product direction

RoleForge is a standalone, mobile-first AI chat and roleplay application.

- Initial platform: browser-first Progressive Web App (PWA).
- Later platform: Android APK using the planned Android integration module.
- Runtime: browser-native HTML, CSS and JavaScript ES modules.
- Current architecture: modular JavaScript, no framework/build step required for the current foundation.
- Development constraint: solo developer and zero-budget preference; favor free/open-source tools and simple solutions.
- Repository: `shaikirfan129/Ai-roleplay-bot`.
- Live app: https://shaikirfan129.github.io/Ai-roleplay-bot/

RoleForge is separate from StoryForge and AURA. Do not conflate their AI characters, roadmaps, or application responsibilities.

### Product behavior and design direction

- Home screen is intentionally minimal, with the animated plasma sphere as the main entry point.
- Fixed bottom navigation has five destinations: Home, Characters, Current Chats, Group Chat, Settings.
- Chat supports a guided roleplay setup prototype: character name, scenario, profile image selection, then an OKAY confirmation.
- Active roleplay has a character header and profile drawer with Visual CRF, Behaviour CRF, Lore CRF and Images tabs.
- Character reference information is organized into three CRF sheets: Visual, Behaviour and Lore.
- AI responses, real CRF research, character persistence and group-chat behavior must only be described as operational after their corresponding modules are implemented.

## 3. Current verified checkpoint

### Module 00 — Core App

Foundation exists in `src/core/` with app startup, config, errors, module registry and router. The project status file has historically described its verification as in progress; do not silently upgrade that status without checking its acceptance tests and browser behavior.

### Module 01 — UI System

**Status: Complete.**

- Implemented and merged to `main` in PR #8.
- Deployed to GitHub Pages.
- User opened the deployed app on an Android phone and supplied screenshots showing the home screen and all five navigation destinations.
- The screenshots verified the visible responsive UI and navigation pages, not the underlying AI, persistent data, or placeholder features.

PR #8: https://github.com/shaikirfan129/Ai-roleplay-bot/pull/8

### Module 02 — Storage System

**Status: In progress. The foundation is implemented on a feature branch; PR #9 is open; CI passed. It is not yet merged or complete.**

Active branch: `module-02-storage-system`

Pull request: https://github.com/shaikirfan129/Ai-roleplay-bot/pull/9

Latest recorded PR head at this checkpoint: `9f593b4bda2734685c8252f18b392d44e3d5d81b`

CI run: https://github.com/shaikirfan129/Ai-roleplay-bot/actions/runs/51685612913

Recorded CI result: **success** (syntax check and Node test suite). Check the live PR and Actions status before relying on this snapshot.

#### Module 02 implementation already added on the feature branch

- `src/storage/record-validation.js`: schema-versioned character/conversation validation and setting-key validation.
- `src/storage/indexed-db.js`: IndexedDB database and local storage API.
- `src/storage/storage-module.js`: storage module registration and initialization.
- `tests/storage.test.js`: validation and unavailable-IndexedDB tests.
- `src/core/app.js`: registers storage before UI and exposes the service through `app.storage`.
- `src/core/config.js`: app version set to 0.4.0.
- `package.json`: syntax checks include the storage files and tests.
- `service-worker.js`: shell cache bumped to v7 and includes storage modules.
- `README.md`, `CHANGELOG.md`, `PROJECT_STATUS.md`: feature-branch documentation updates.

#### Database design currently implemented

Database: `roleforge-local`  
IndexedDB version: `1`

Object stores:
- `characters` — character profile records, including room for Visual/Behaviour/Lore CRF data.
- `conversations` — conversation metadata and message arrays.
- `assets` — image/file Blob data and related metadata.
- `settings` — app preferences.
- `meta` — schema-version metadata.

The storage API provides explicit save/get/list/delete operations for characters, conversations and assets, and get/set/list/delete operations for settings. The storage module initializes before the UI module and exposes the storage service on the app instance as `app.storage`.

#### Module 02 boundaries

- Storage is browser-local IndexedDB only. It is not cloud sync or a backend.
- Data is scoped to the browser/origin and may be lost if the user clears site data or uses another browser/device.
- Do not store API keys, passwords, access tokens or other secrets in this database.
- The current UI is not yet wired to save characters, chats, or uploaded images through the new storage API.
- Cross-device sync, account data and remote APIs are out of scope for this module.

#### Remaining Module 02 work

1. Review PR #9 and the current feature branch against `main`; fix any defects before merge.
2. Add realistic IndexedDB integration tests, preferably with a lightweight test-only IndexedDB implementation if available without adding runtime dependencies.
3. Verify database upgrade/object-store creation and CRUD operations: create, read, update, list and delete.
4. Verify character and conversation records survive page reloads.
5. Verify image Blob save/read round-trip, metadata and deletion.
6. Verify settings persistence and schema metadata.
7. Verify the app reports IndexedDB unavailability clearly and does not silently pretend data was saved.
8. Test in a real browser, especially Android Chrome: open app, reload, inspect storage behavior, and ensure Module 01 routes still work.
9. Recheck PWA service-worker caching after storage files are added.
10. Update this handoff, `PROJECT_STATUS.md` and `CHANGELOG.md` with actual test outcomes.
11. Merge PR #9 only after review and acceptance checks. Deploy and smoke-test the live app after merge.
12. Mark Module 02 complete only after the above acceptance checks pass.

## 4. Module 02 acceptance checklist

- [ ] IndexedDB database opens and all required stores exist.
- [ ] Database schema version is recorded and upgrade path is understood.
- [ ] Character create/read/update/list/delete works.
- [ ] Conversation create/read/update/list/delete works.
- [ ] Asset Blob save/read/list/delete works.
- [ ] Settings set/get/list/delete works.
- [ ] Invalid records are rejected with clear errors.
- [ ] Data survives browser reload.
- [ ] Unavailable or blocked IndexedDB produces a visible, actionable error.
- [ ] No API keys or secrets are persisted in this storage layer.
- [ ] Existing Module 01 UI and navigation still work.
- [ ] Automated checks pass.
- [ ] Android browser smoke test passes.
- [ ] PR is merged and deployed app is smoke-tested.
- [ ] Documentation and roadmap statuses are updated.

## 5. Official roadmap — Modules 00 to 23

This is the planned 24-module roadmap. A module marked planned is not implemented merely because it appears here.

| Module | Name | Current recorded status |
|---:|---|---|
| 00 | Core App | Implemented; verify acceptance state |
| 01 | UI System | Complete |
| 02 | Storage System | In progress — PR #9 open; CI passed; browser acceptance pending |
| 03 | Backend & API | Planned |
| 04 | Account & API Activation | Planned |
| 05 | Model Manager | Planned |
| 06 | Provider Manager | Planned |
| 07 | Normal Chat Engine | Planned |
| 08 | Roleplay Engine | Planned |
| 09 | Conversation Manager | Planned |
| 10 | Character Library | Planned |
| 11 | Character Research Engine | Planned |
| 12 | Character CRF Manager | Planned |
| 13 | Scenario Engine | Planned |
| 14 | Character State Engine | Planned |
| 15 | Emotion & Relationship Engine | Planned |
| 16 | Group Chat Engine | Planned |
| 17 | Universe & Relationship Resolver | Planned |
| 18 | Social Interaction Engine | Planned |
| 19 | Memory Manager | Planned |
| 20 | Proactive Messaging | Planned |
| 21 | Image Generation Engine | Planned |
| 22 | AURA Connector | Planned |
| 23 | Android Integration | Planned |

Do not reorder or rename roadmap modules without discussing and documenting the reason. Keep the roadmap as the single source of truth.

## 6. Architecture and development rules

- Preserve working app behavior. Do not rewrite the application just to add a module.
- Build one module at a time with a clear interface and explicit ownership of data.
- Keep modules small and avoid unnecessary abstractions or dependencies.
- Keep storage independent from UI rendering and AI provider code.
- Do not make the UI depend on IndexedDB implementation details; use the storage service API.
- Do not introduce cloud services or paid dependencies without a clear need and user approval.
- Do not commit API keys, tokens, passwords, personal credentials or secret configuration.
- When replacing legacy code, implement and verify the replacement first; move old code only after regression checks.
- Update service-worker cache version whenever cached app-shell files change.
- Run `npm run check` and `npm test` after changes.
- Add tests for every new module's public behavior and error cases.
- Use a feature branch and pull request for module work. Do not push unreviewed experimental work directly to `main`.
- Update `PROJECT_STATUS.md`, `CHANGELOG.md` and this handoff whenever the implementation checkpoint changes.
- Clearly distinguish implemented, tested, merged, deployed and browser-verified states.

## 7. Local development

Requirements: Node.js 20+.

```sh
git clone https://github.com/shaikirfan129/Ai-roleplay-bot.git
cd Ai-roleplay-bot
npm test
npm run check
python -m http.server 4173
```

Open http://localhost:4173.

Useful commands:
- `npm test` — run the Node test suite.
- `npm run check` — syntax-check application and test JavaScript.
- `git status` — inspect local changes.
- `git branch -a` — inspect local and remote branches.

Before beginning work, fetch the latest `main` and inspect the active pull request branch. Do not assume the checkpoint above is still current.

## 8. Immediate next action

Resume **Module 02 verification** on branch `module-02-storage-system` and PR #9. Start by reviewing the latest PR head and CI status, then complete the IndexedDB CRUD, Blob persistence, reload and Android browser acceptance checks. Do not start Module 03 until Module 02 is merged, deployed, and marked complete.
