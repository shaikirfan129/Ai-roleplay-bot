# RoleForge

RoleForge is an independent, mobile-first AI chat and roleplay platform. It is being developed as a browser-first Progressive Web App, with Android packaging planned for Module 23.

## Development

- Runtime: browser-native HTML, CSS and JavaScript ES modules.
- Node.js 20 or newer for syntax checks and tests.
- No build step or framework is required for the current foundation.
- Run the app from a local static HTTP server; service workers do not work from ordinary file URLs.

## Run locally

```sh
git clone -b test https://github.com/shaikirfan129/Ai-roleplay-bot.git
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
- `src/ui/`: UI module, page rendering and stylesheet.
- `tests/`: syntax-adjacent, import-link, router, registry and UI smoke tests.
- `service-worker.js`: PWA app-shell caching.
- `manifest.json`: install metadata and app icon.

Keep modules small and independent. Use clear imports and simple interfaces. Update the service-worker cache version whenever cached app-shell files change.

## Roadmap

See [PROJECT_STATUS.md](./PROJECT_STATUS.md). The official roadmap is Module 00 through Module 23. A planned module is not complete until its acceptance checks pass.

## Security

Never commit API keys, tokens, local credential files or production secrets. Browser storage is not a secure secret vault.
