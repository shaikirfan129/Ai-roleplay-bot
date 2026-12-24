# RoleForge — Project Status

Last updated: 2026-12-25

## Current milestone

**Module 01 — Minimal Home and Chat UI**

Status: First interaction prototype in progress. AI and character research integrations are not connected.

### Included in this UI prototype

- Minimal home screen with one animated, tappable energy sphere.
- Tap sphere or Start Conversation to open a clean chat screen.
- Normal-chat conversation layout.
- Typing "roleplay" starts a guided character and scenario setup.
- Character image upload and confirmation step.
- Active-character chat theme preview.
- Character profile panel with Visual, Behaviour and Lore CRF tabs.
- Character image gallery for images uploaded in this prototype.

### Not connected yet

- Real Normal Chat Engine or AI provider response.
- Character search/research from the internet.
- Real Visual, Behaviour and Lore CRF retrieval or loading.
- Automatic costume-color extraction from a character's image.
- AI-generated character images or a persistent received-image gallery.
- Saved conversations, profiles or uploaded images.

These integrations must be implemented by their own roadmap modules. The UI must not display demo content as if live character research or AI activation has happened.

## Verification

Run `npm run check` and `npm test` for every change. Also verify the home-to-chat flow, roleplay setup, image selection, activation preview, profile tabs and responsive layout in a browser.

## Official roadmap

The roadmap contains exactly 24 modules, numbered Module 00 through Module 23. Planned modules are not complete until their implementation and acceptance checks pass.

| Module | Name | Status |
|---:|---|---|
| 00 | Core App | Implemented — verification in progress |
| 01 | UI System | Minimal home/chat prototype — verification in progress |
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
