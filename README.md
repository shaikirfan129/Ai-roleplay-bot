# RoleForge

RoleForge is an independent, mobile-first AI chat and roleplay platform. It is being developed as a browser-first Progressive Web App, with Android packaging planned for a later phase.

## Development

- Runtime: browser-native HTML, CSS and JavaScript (ES modules).
- Local persistence: IndexedDB (planned in Module 02).
- Initial AI provider: OpenRouter, behind a provider-independent interface.
- Android: Capacitor packaging is planned after the PWA is verified.

### Requirements

- Node.js 20 or newer for the built-in test runner.
- A static HTTP server for browser development. Service workers do not run from ordinary file URLs.

### Checks

```sh
npm test
npm run check
```

## Architecture

The application bootstrap, configuration, routing and module registry live under `src/core/`. Feature modules are added only when their roadmap milestone begins. The UI system is a separate Module 01 responsibility.

## Roadmap status

See [PROJECT_STATUS.md](./PROJECT_STATUS.md). Planned modules are not considered implemented until their acceptance checks pass.

## Security

Never commit API keys, tokens, local credential files or production secrets. Browser storage is not a secure secret vault.