# RoleForge — Project Status

Last updated: 2026-12-25

## Current milestone

**Module 01 — UI System**

Status: Complete — the approved responsive UI shell and first-interaction prototype are implemented, merged into `main`, and deployed to GitHub Pages.

### Delivered

- Minimal home screen with animated, tappable energy sphere.
- Start a new chat entry point and chat-screen layout.
- Guided roleplay setup UI for character, scenario, image selection and activation preview.
- Active-character chat header and profile drawer.
- Visual CRF, Behaviour CRF, Lore CRF and Images profile tabs.
- Fixed five-tab bottom navigation: Home, Characters, Current Chats, Group Chat and Settings.
- Responsive dark navy/cyan visual system.
- Placeholder screens for feature areas whose engines are scheduled for later modules.

### Module 01 scope boundary

Module 01 completes the UI system and interaction prototypes. It does not claim that the underlying features are operational. The following remain for their own roadmap modules:

- Real Normal Chat Engine or AI provider responses.
- Persistent character profiles, uploaded images and conversations.
- Character research and live Visual, Behaviour or Lore CRF retrieval.
- Automatic costume/color extraction or AI image generation.
- Functional character-library, group-chat and settings data workflows.

The UI must not present demo content as live research, saved data or an active AI response.

## Verification

- GitHub Actions CI passed for the Module 01 feature branch before merge (syntax checks and automated tests).
- Module 01 was merged into `main` in PR #8.
- The deployed GitHub Pages app was opened on an Android phone; the screenshots confirm the home screen and all five navigation destinations render at mobile width.
- The screenshots verify the visible UI and navigation pages. They do not verify AI responses, persistent storage, or the later feature modules.

Run `npm run check` and `npm test` for every subsequent change. Recheck the home-to-chat flow, roleplay setup, image selection, activation preview, profile tabs and responsive layout when modifying the UI.

## Official roadmap

The roadmap contains exactly 24 modules, numbered Module 00 through Module 23. Planned modules are not complete until their implementation and acceptance checks pass.

| Module | Name | Status |
|---:|---|---|
| 00 | Core App | Implemented — verification in progress |
| 01 | UI System | Complete — UI implemented, merged, deployed and visually checked on Android |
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

- Keep modules independent with clear, small interfaces.
- Prefer simple code and avoid unnecessary abstractions.
- Check imports, paths, module connections, syntax and tests after changes.
- Preserve working code and verify replacements before removing legacy code.
- Never commit API keys, tokens or production secrets.
