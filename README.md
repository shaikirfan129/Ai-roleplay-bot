# RoleForge

RoleForge is a standalone, mobile-first AI chat and roleplay PWA.

## Continue in a new ChatGPT conversation

Use the compact [Current Development Handoff](./DEVELOPMENT_HANDOFF.md). It contains the current verified checkpoint and **only the next task to develop**, not the full future roadmap.

- [View handoff](./DEVELOPMENT_HANDOFF.md)
- [Download handoff Markdown](https://raw.githubusercontent.com/shaikirfan129/Ai-roleplay-bot/main/DEVELOPMENT_HANDOFF.md)
- [Current project status](./PROJECT_STATUS.md)

Give the repository link or the downloaded handoff file to a new chat and ask it to read the checkpoint, inspect the live GitHub PR/CI state, and continue from the next task only.

## Development

- Browser-first PWA using native HTML, CSS and JavaScript ES modules.
- Node.js 20+ for checks.
- Run locally with `python -m http.server 4173` and open http://localhost:4173.
- Run `npm test` and `npm run check` before submitting changes.

Never commit API keys, tokens, passwords, or other secrets.
