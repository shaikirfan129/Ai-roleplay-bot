# RoleForge — Project Status

Last updated: 2026-12-25

## Current milestone

**Module 02 — Storage System**

Status: In progress — IndexedDB foundation and storage service implemented on the feature branch. Automated verification and browser integration checks are pending.

### Module 01 — UI System

Status: Complete — the approved responsive UI shell and first-interaction prototype are implemented, merged into `main`, and deployed to GitHub Pages.

Delivered:
- Minimal home screen with animated, tappable energy sphere.
- Start a new chat entry point and chat-screen layout.
- Guided roleplay setup UI for character, scenario, image selection and activation preview.
- Active-character chat header and profile drawer.
- Visual CRF, Behaviour CRF, Lore CRF and Images profile tabs.
- Fixed five-tab bottom navigation: Home, Characters, Current Chats, Group Chat and Settings.
- Responsive dark navy/cyan visual system.
- Placeholder screens for feature areas whose engines are scheduled for later modules.

Module 01 completes the UI system and interaction prototypes. It does not claim that the underlying features are operational. AI responses, persistent character profiles, uploaded images and conversations, character research/CRF retrieval, and functional data workflows remain future module work.

## Module 02 — Storage System

### Implemented on the current feature branch

- Versioned IndexedDB database: `roleforge-local`, schema version 1.
- Object stores for characters, conversations, assets, settings and schema metadata.
- Schema-versioned character and conversation records with basic validation.
- Local image/file Blob storage with metadata and optional related-record references.
- Settings get/set/list/delete operations.
- Explicit storage service methods for save/get/list/delete operations.
- Storage module registered before the UI module; initialized service is exposed through `app.storage`.
- Service-worker cache updated to include storage modules.

### Scope boundaries

- This is local browser storage only; it is not cloud synchronization or a secure secret vault.
- UI workflows have not yet been wired to persist characters, chats or image uploads.
- No API keys or credentials may be stored in this database.
- Cross-device sync, backend APIs and account-level data are outside Module 02.

### Verification still required

- Run `npm run check` and `npm test` in CI.
- Exercise IndexedDB create/read/update/delete operations in a real browser.
- Verify data survives reloads and that existing Module 01 routes still render.
- Verify asset Blob round-tripping and storage behavior when IndexedDB is unavailable.

## Official roadmap

The roadmap contains exactly 24 modules, numbered Module 00 through Module 23. Planned modules are not complete until their implementation and acceptance checks pass.

| Module | Name | Status |
|---:|---|---|
| 00 | Core App | Implemented — verification in progress |
| 01 | UI System | Complete — UI implemented, merged, deployed and visually checked on Android |
| 02 | Storage System | In progress — IndexedDB foundation implemented; verification pending |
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

## Development rules

- Keep modules independent with clear, small interfaces.
- Prefer simple code and avoid unnecessary abstractions.
- Check imports, paths, module connections, syntax and tests after changes.
- Preserve working code and verify replacements before removing legacy code.
- Never commit API keys, tokens or production secrets.
