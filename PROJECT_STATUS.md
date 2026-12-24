# RoleForge — Project Status

Last updated: 2026-12-24

## Current milestone

**Module 00 — Core App**

Status: Implemented — pending verification.

### Included in this milestone

- Application configuration and startup.
- Central module registry with duplicate validation and one-time initialization.
- Basic route registration, resolution and browser history handling.
- Central startup and service-worker error reporting.
- PWA manifest and minimal app-shell service worker.
- Node built-in tests for module registry and router.

### Verification required

- Run `npm test`.
- Run `npm run check`.
- Open the app through a local HTTP server and verify startup and service-worker registration.
- Verify offline app-shell loading after the first successful visit.

Module 00 must not be marked Verified Complete until these checks pass.

## Roadmap

| Module | Name | Status |
|---:|---|---|
| 00 | Core App | Implemented — pending verification |
| 01 | UI System | Planned |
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