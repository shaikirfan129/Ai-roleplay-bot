# Module 03 — Backend & API System

**Status:** Complete — PR #10 merged after automated acceptance passed  
**Branch:** `module-03-backend-api`  
**Prerequisites:** Module 00 Core App, Module 01 UI System, Module 02 Storage System.

## Goal

Provide a provider-independent communication layer that future Normal Chat and Roleplay modules can call without coupling conversation logic to a specific AI vendor.

## Scope

1. Provider-neutral request client and provider configuration.
2. OpenRouter as the initial OpenAI-compatible provider.
3. Runtime-only API credential injection; no key storage in IndexedDB, source files, URLs, logs, or Git history.
4. Request validation and normalized completion responses.
5. Typed errors for authentication, permission, rate limits, provider failures, invalid responses, timeout/cancellation and network failures.
6. Explicit request cancellation and bounded request duration.
7. Unit and integration tests using mocked Fetch; no paid API calls required for CI.
8. App-level API service registration for later modules.

## Explicit exclusions

- Account screens and key activation UX (Module 04).
- Model catalogue, model selection UI and fallback policy (Module 05).
- Provider management UI or multi-provider catalogue (Module 06).
- Normal Chat and Roleplay prompt/conversation engines (Modules 07–08).
- Streaming UI, group chat, memory, AURA and Android packaging.
- A hosted server or secrets service: the current product is a static GitHub Pages PWA. Do not introduce a paid backend dependency or pretend browser code is a secure server-side proxy.

## Security and cost rules

- A caller must explicitly supply a credential for each request; this module does not read credentials from storage.
- Never log request headers, request bodies, credentials, or raw provider error payloads.
- No automatic retries or model fallback. Rate limits and transient errors are surfaced to the caller.
- Do not make live provider requests in automated tests.
- The browser sends provider requests directly; provider CORS and key exposure risks must be documented before production use. A browser-held key is not a server secret.

## Initial implementation

- `src/api/api-errors.js`: typed and normalized API errors.
- `src/api/provider-client.js`: Fetch-based OpenAI-compatible chat-completion transport; OpenRouter default endpoint and configurable endpoint.
- `src/api/api-module.js`: app module registration and service exposure as `app.apiClient`.
- `tests/api-client.test.js`: request shape, endpoint substitution, validation, authentication/rate-limit/network error tests, and module registration.
- API module is initialized after local storage and before UI.
- Service-worker shell cache updated to v8.

## Acceptance criteria

- [x] API client validates key, model and messages before network access.
- [ ] OpenRouter-compatible request sends the expected JSON and bearer header.
- [ ] Provider endpoint can be changed without changing the consumer contract.
- [ ] Successful response is normalized.
- [ ] Authentication, rate-limit, provider, malformed-response and network errors are typed and safe.
- [ ] Cancellation and timeout are handled.
- [ ] No credentials are stored or logged; no retries or paid fallback occur.
- [ ] API module is registered and exposed through the app.
- [ ] Existing Module 01 routes and Module 02 storage tests remain green.
- [ ] `npm run check` and `npm test` pass in CI.
- [ ] Android Chrome smoke test confirms the PWA still starts and navigates.

## Merge and verification record

- PR #10: https://github.com/shaikirfan129/Ai-roleplay-bot/pull/10
- Squash merge commit: `c4299fc69e01f7b0e8cc424b4d7533c74f538af7`.
- Latest passing CI: https://github.com/shaikirfan129/Ai-roleplay-bot/actions/runs/51691487644.
- The workflow installed Chromium, ran JavaScript syntax checks, and passed the full Node test suite, including the browser navigation and IndexedDB persistence acceptance tests.
- CI uses headless Chromium; physical Android Chrome smoke test after this merge remains pending.
- No live paid-provider request was made. Provider CORS and browser API-key exposure remain important limitations of a static PWA.

## Follow-on work

Account/API activation (Module 04) supplies credentials securely at runtime. Model Manager (Module 05) and Provider Manager (Module 06) will later own model/provider discovery and selection. Chat engines consume this module through the stable `app.apiClient.createChatCompletion()` interface.
