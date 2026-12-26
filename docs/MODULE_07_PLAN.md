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
The current increment supports persistence, model-aware SSE streaming, token rendering, retry/regenerate service primitives, cancellation signal plumbing, error state, and a basic saved-conversation list. Partial streamed text is not yet checkpointed to IndexedDB before the provider finishes; stop/retry controls and complete browser acceptance remain pending. Do not mark the module complete until those checks pass.

## Security
The credential is supplied only by `accountActivation.createChatCompletion`. Tests use mock account services. No credential fixtures are stored in this module.
