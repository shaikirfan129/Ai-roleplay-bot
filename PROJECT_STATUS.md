# RoleForge — Project Status

Last updated: 2026-12-24

## Current milestone

**Module 00 — Core App and Module 01 — UI System**

Status: Foundation and first UI preview implemented. Browser and Android-device acceptance testing is still required.

### Implemented foundation

- Browser-native JavaScript ES modules.
- Central application startup and configuration.
- Simple module registry and client-side router.
- GitHub Pages project-path support and deep-link recovery.
- Startup error display.
- Service-worker app-shell caching with versioned updates.
- PWA manifest and application icon.
- Syntax, import-path, router, module-registry and UI smoke tests.

### Implemented UI preview

- Mobile-first Tech Utility visual system.
- Responsive desktop sidebar and mobile bottom navigation.
- Secondary navigation drawer.
- Home dashboard and sample character catalogue.
- Character search and profile preview.
- Placeholder pages for sessions, scenes, groups, CRF, memory, model/API and settings.

### Not implemented yet

- Persistent character, session or settings data.
- AI provider requests, normal chat or roleplay execution.
- Model/provider management and API-key activation.
- CRF editing and character state/memory systems.
- Group chat, proactive messaging or image generation.
- Capacitor Android packaging.

## Verification

Automated checks run in GitHub Actions:

- `npm run check` — JavaScript syntax checks.
- `npm test` — module, router, import and UI smoke tests.
- Local import and service-worker asset references are checked for missing files.

Still requires manual verification on desktop and Android Chrome:

- App startup and all navigation controls.
- Character search and profile-to-session flow.
- Browser refresh on nested routes.
- PWA installation and application icon.
- Offline startup after the first successful visit.

## Official RoleForge roadmap

The roadmap contains exactly 24 modules, numbered Module 00 through Module 23. Planned modules must not be marked complete until their implementation and acceptance checks pass.

| Module | Name | Status |
|---:|---|---|
| 00 | Core App | Implemented — verification in progress |
| 01 | UI System | First implementation — verification in progress |
| 02 | Storage System | Planned |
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

- Keep modules independent and connect them through clear, small interfaces.
- Prefer straightforward code over unnecessary abstractions.
- Check every import, path, module connection, syntax check and test after changes.
- Do not start a dependent module until its required foundation is verified.
- Preserve working code. Move or remove legacy code only after its replacement is implemented and tested.
- Keep RoleForge independent from StoryForge and AURA, except for the planned AURA connector in Module 22.
- Never commit API keys, tokens or production secrets.
