# RoleForge

RoleForge is an independent, mobile-first AI chat and roleplay platform. It is being developed as a browser-first Progressive Web App, with Android packaging planned for Module 23.

## Development

- Runtime: browser-native HTML, CSS and JavaScript ES modules.
- Node.js 20 or newer for syntax checks and tests.
- No build step or framework is required for the current foundation.
- Run the app from a local static HTTP server; service workers do not work from ordinary file URLs.
- Local user data is stored in IndexedDB. Clearing site data or using a different browser/device can remove or separate that data.

## Run locally

```sh
git clone -b main https://github.com/shaikirfan129/Ai-roleplay-bot.git
cd Ai-roleplay-bot
npm test
npm run check
python -m http.server 4173
```

Open http://localhost:4173.

## Checks

```sh
npm run check
npm test
```

GitHub Actions runs both checks for pull requests and pushes to `main`.

## Project structure

- `src/main.js`: browser entry point and startup error display.
- `src/core/`: app configuration, startup, errors, module registry and router.
- `src/storage/`: IndexedDB database, record validation and storage module registration.
- `src/ui/`: UI module, page rendering and stylesheet.
- `tests/`: syntax-adjacent, import-link, router, registry, UI and storage tests.
- `service-worker.js`: PWA app-shell caching.
- `manifest.json`: install metadata and app icon.

## Local storage contract

Module 02 creates the `roleforge-local` IndexedDB database (schema version 1) with stores for:

- `characters`: character profile and CRF data records.
- `conversations`: conversation metadata and message arrays.
- `assets`: image/file Blobs and their metadata.
- `settings`: app preferences.
- `meta`: storage schema version metadata.

The storage service is available as `app.storage` after app startup. It exposes explicit save/get/list/delete operations for characters, conversations and assets, plus get/set/list/delete operations for settings. Records are schema-versioned and validated before writes.

This is browser-local storage, not cloud sync or a secure credential vault. Do not store API keys or secrets here. The UI has not yet been connected to the storage API; that integration belongs to the relevant feature modules.

## Roadmap

See [PROJECT_STATUS.md](./PROJECT_STATUS.md). The official roadmap is Module 00 through Module 23. A planned module is not complete until its acceptance checks pass.

## Security

Never commit API keys, tokens, local credential files or production secrets. Browser storage is not a secure secret vault.
