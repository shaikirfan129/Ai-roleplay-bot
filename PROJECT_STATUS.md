# RoleForge — Project Status

Last updated: 2026-12-24

## Current milestone

**Module 01 — UI System**

Status: In Progress — first implementation milestone.

### Included in this milestone

- Mobile-first Tech Utility visual system using deep navy, cyan and teal.
- Responsive application shell with desktop sidebar and mobile bottom navigation.
- Secondary navigation drawer.
- Home dashboard, sample character library and profile preview.
- Sessions, scenes, groups, CRF, memory, model and settings placeholder views.
- Search filtering for sample character cards.
- Updated app-shell service-worker cache.

### Not included

- Persistent character or session data (Module 02).
- Real chat, AI provider requests or roleplay execution (Modules 03–09).
- CRF editing and character research (Modules 11–12).
- Real portrait assets; current character cards use initials as placeholders.

### Verification required

- Run `npm test`.
- Run `npm run check`.
- Verify mobile and desktop navigation in a browser.
- Verify character search and profile navigation.
- Verify GitHub Pages deployment and offline shell after first visit.

## Roadmap

| Module | Name | Status |
|---:|---|---|
| 00 | Core App | Implemented — pending full verification |
| 01 | UI System | In Progress — first implementation milestone |
| 02 | Storage System | Planned |
| 03 | Backend & API System | Planned |
| 04 | Account & API Activation | Planned |
| 05 | Model Manager | Planned |
| 06 | Provider Manager | Planned |
| 07 | Normal Chat Engine | Planned |
| 08 | Roleplay Engine | Planned |
| 09 | Conversation Manager | Planned |
| 10–20 | Character intelligence and social roleplay | Planned |
| 21–23 | Advanced capabilities and platform integration | Planned |

## Notes

- RoleForge remains independent of AURA.
- Android APK packaging is a later phase.
- No provider credentials are stored in this repository.
- Do not move legacy code into an `old` folder unless a replacement has been implemented and regression-verified.
