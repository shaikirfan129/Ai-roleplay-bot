# Module 07 — Normal Chat

Status: implementation complete pending automated and user acceptance. Do not merge until all acceptance checks pass.

## Scope delivered
- App-owned normal conversation lifecycle: create, list, open/resume, append, and delete.
- Persist full transcript, timestamps, title, model attribution, status and interrupted-response metadata in the existing IndexedDB conversations repository.
- Resolve the currently selected model for every new turn. Earlier messages retain their original model attribution and the transcript is independent of the provider/model selection.
- Stream OpenRouter SSE responses and render tokens incrementally.
- Stop generation through AbortController; preserve partial streamed text as an interrupted assistant message.
- Persist provider errors and support retrying a failed turn and regenerating the latest assistant response.
- Show saved conversations in Current Chats, reopen them, and delete them.
- Preserve the guided roleplay entry command and leave Module 08 roleplay engine behavior isolated.
- Keep the existing five-tab navigation and app-owned transcript model.

## Interfaces
- `createConversationService({ storage, accountActivation, modelManager, providerManager })`
- `createConversationModule()` registers `app.conversationService`.
- Uses `app.storage`, `app.accountActivation`, `app.modelManager`, and `app.providerManager`; no direct IndexedDB access from UI.
- Conversation messages retain legacy `sender` and `text` fields with optional `id`, `createdAt`, `modelId`, `usage`, and `interrupted` metadata.

## Security
- Generation calls go only through the existing `accountActivation.createChatCompletion()` path.
- The active API key remains in the existing runtime-only credential closure. Module 07 never reads, duplicates, persists, logs, or exposes it.
- Automated tests use mock credentials and mock provider responses. Never put a real key in tests, GitHub, local storage, IndexedDB, logs, or conversation records.

## Acceptance coverage added
- Conversation create/list/open/delete and persistence.
- Model switching across turns without rewriting earlier model attribution.
- Provider failure state and retry.
- Regenerate without duplicating the user message.
- Cancellation, generation-lock release, partial streamed response preservation, and conversation isolation when switching chats during a request.
- SSE token assembly and incremental callback behavior.
- IndexedDB preservation of message metadata.
- Real Chromium end-to-end path: activate a mocked OpenRouter key, select a mocked model, stream a normal chat, verify the authenticated request shape, reopen the persisted conversation, and delete it.
- Existing regression suite remains required: `npm run check` and `npm test`.

## Remaining verification gates
- GitHub Actions on the PR head must pass syntax checks, all Node tests, and the real Chromium suite.
- Inspect the exact CI run and jobs; do not infer success from a successful earlier module or a different commit.
- The user should confirm the deployed/local PWA works with the already-activated OpenRouter key. CI cannot access the user's local runtime key.
- Only after all required checks pass should PR #16 be merged. Then update `DEVELOPMENT_HANDOFF.md` with the merge SHA and exact CI evidence.
