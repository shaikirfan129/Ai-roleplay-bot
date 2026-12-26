# Module 08 — Roleplay Engine

## Status
Implementation started on `module-08-roleplay-engine`. This branch is based on the latest published `main` checkpoint. The repository's published handoff still identifies Module 07 as the next task, so this first increment is deliberately isolated and does not replace or claim completion of Module 07.

## Goal
Start, continue, and resume a single-character roleplay session while keeping its transcript owned by RoleForge. The active model is resolved for each turn so changing the selected model does not reset the scene or transcript.

## Scope in this increment
- A provider-independent roleplay prompt builder.
- A small roleplay engine service using the existing storage, account activation, model manager, and provider manager contracts.
- Session creation and restoration using the existing conversation store.
- Single-character context: character identity, Visual/Behaviour/Lore CRF text, current scenario, optional temporary state, and transcript.
- User-agency guardrails: never author the user's dialogue, actions, decisions, or private thoughts.
- Unit tests with mocked services; no live API key or paid model request.

## Explicit boundaries
- Character Library (Module 10), Research (Module 11), CRF Manager (Module 12), Scenario Engine (Module 13), Character State (Module 14), Emotion/Relationship (Module 15), Memory (Module 19), and Conversation Manager (Module 09) are not implemented here. Module 08 accepts structured character/scenario/state inputs and does not invent those modules.
- No group chat, autonomous state mutation, memory extraction, character research, image generation, or custom-provider credential activation.
- Existing normal-chat flow and five-tab UI must remain unchanged.
- Existing IndexedDB conversation validation currently normalizes messages to `sender` and `text`; roleplay metadata is stored on the conversation record without changing the shared message contract.

## Acceptance criteria
1. Create a roleplay session with a character and scene.
2. Build a system prompt containing only supplied character/CRF/scenario/state context and clear roleplay/agency instructions.
3. Send user and assistant turns through the existing OpenRouter account activation boundary.
4. Persist the transcript and roleplay metadata locally.
5. Resume a saved roleplay session with its context and transcript.
6. Read the selected model on every turn; switching models must not clear or rewrite the transcript.
7. Reject missing dependencies, missing model selection, invalid session input, and unsupported provider configuration with actionable errors.
8. Unit tests pass without network access or real credentials.

## Integration sequence
1. Land and verify the isolated engine contract.
2. Rebase/integrate against the confirmed working Module 07 implementation.
3. Wire the existing guided roleplay setup and chat UI to the engine without changing normal-chat behavior.
4. Add browser acceptance coverage and bump the service-worker cache for every newly cached asset.
5. Update `PROJECT_STATUS.md` and `DEVELOPMENT_HANDOFF.md` only after the corresponding checks pass.
