# Module 07 — Normal Chat

Status: implementation in progress; acceptance not yet claimed.

## Scope
- App-owned normal conversation lifecycle: create, list, open/resume, append, delete.
- Persist transcript in the existing IndexedDB conversations repository.
- Use the existing account activation session for OpenRouter requests. Never read, duplicate, persist, log, or expose the runtime API key.
- Resolve the selected model at each turn so changing models affects future turns without rewriting prior transcript.
- Keep roleplay setup and Module 08 behavior outside this module.

## Interfaces
- `createConversationService({ storage, accountActivation, modelManager, providerManager })`
- `createConversationModule()` registers the service on the app.
- Conversation records retain legacy `sender` and `text` fields and add optional message IDs, timestamps and model attribution.

## Current implementation notes
The first service increment supports persistence, model-aware non-streaming completion, retry/regenerate primitives, cancellation signal plumbing, and error state. Streaming token rendering, full conversation-list UI, stop/retry controls, browser acceptance and deployment checks remain pending. Do not mark the module complete until those checks pass.

## Security
The credential is supplied only by `accountActivation.createChatCompletion`. Tests use mock account services. No credential fixtures are stored in this module.
