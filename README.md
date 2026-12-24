# RoleForge

RoleForge is an independent, mobile-first AI chat and roleplay platform. It is being developed as a browser-first Progressive Web App, with Android packaging planned for Module 23.

## Continue this project in a new chat

**Read [DEVELOPMENT_HANDOFF.md](./DEVELOPMENT_HANDOFF.md) first.** It records the product direction, architecture rules, module roadmap, current branch/PR, verified progress, unfinished tasks, and exact restart instructions. Give a new assistant this repository link and ask it to continue from the handoff checkpoint.

- [Development Handoff & Restart Guide](./DEVELOPMENT_HANDOFF.md)
- [Current Project Status](./PROJECT_STATUS.md)
- [Changelog](./CHANGELOG.md)

## Development

- Runtime: browser-native HTML, CSS and JavaScript ES modules.
- Node.js 20 or newer for syntax checks and tests.
- No build step or framework is required for the current foundation.
- Run the app from a local static HTTP server; service workers do not work from ordinary file URLs.
- Local user data is stored in IndexedDB. Clearing site data or using a different browser/device can remove or separate that data.

## Run locally

```sh
git clone https://github.com/shaikirfan129/Ai-roleplay-bot.git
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
- `src/storage/`: IndexedDB database, record validation and storage module.
- `src/ui/`: UI module, page rendering and stylesheet.
- `tests/`: automated tests for imports, config, router, registry, UI and storage.
- `service-worker.js`: PWA app-shell caching.
- `manifest.json`: install metadata and app icon.

Keep modules small and independent. Use clear imports and simple interfaces. Update the service-worker cache version whenever cached app-shell files change.

## Roadmap

See [PROJECT_STATUS.md](./PROJECT_STATUS.md) and the detailed [Development Handoff](./DEVELOPMENT_HANDOFF.md). The official roadmap is Module 00 through Module 23. A planned module is not complete until its acceptance checks pass.

## Security

Never commit API keys, tokens, local credential files or production secrets. Browser storage is not a secure secret vault.
