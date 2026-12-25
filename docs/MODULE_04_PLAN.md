# Module 04 — Account & API Activation

**Status:** Complete — PR #11 merged after automated acceptance passed
**Branch:** `module-04-account-api-activation`
**Prerequisites:** Modules 00–03.

## Goal

Give the user a clear Account/Settings flow to enter an OpenRouter API key, activate it for the current app session, check whether the key is accepted, and deactivate it. Keep this module independent of chat and model-selection features.

## Security decision

RoleForge is currently a static GitHub Pages PWA. It has no trusted server and cannot safely hide a provider credential from the browser. Browser JavaScript, devtools, extensions, and compromised page scripts can access a key while it is active. HTTPS protects transport but does not turn browser storage into a secret vault.

Therefore this module uses **session-only credential storage in memory**:
- Never write the key to IndexedDB, localStorage, sessionStorage, Cache Storage, URL, logs, analytics, source files, or Git.
- Do not persist the key across reloads or browser restarts.
- Clear it on explicit deactivation and when the page session ends; do not claim this is equivalent to secure server-side storage.
- Never render the full key after submission. Mask the field and clear its value after successful activation.
- Explain that users should use a restricted/low-balance provider key and revoke it if exposed.
- A future hosted backend or native secure-storage design can be considered separately; do not introduce paid infrastructure in this module.

## Scope

1. Account section within the existing Settings screen; preserve the existing navigation and visual system.
2. OpenRouter API key input with show/hide control, validation and accessible status messaging.
3. Explicit Activate and Deactivate actions.
4. Validate credentials using OpenRouter's non-generation authentication/key information endpoint (no paid model completion and no token spend).
5. Runtime credential service that exposes only activation status and a controlled way for Module 03 request callers to obtain/use the active key; avoid returning or logging it unnecessarily.
6. Clear, safe errors for invalid key, network/CORS failure, provider outage and malformed response.
7. Session-only behavior with reload/deactivation tests.
8. Mocked network tests and real Chromium UI tests; no real key or paid provider calls in CI.
9. Document static-PWA limitations and the later secure-backend/native-storage options.

## Explicit exclusions

- Account registration, password login, cloud identity or user profiles.
- API key persistence/encryption in browser storage.
- Model catalogue/selection (Module 05), provider manager (Module 06), chat engines (Modules 07–08), or streaming.
- Real model generation, paid requests, usage/billing dashboards or automatic key rotation.
- Hosted backend or paid secrets service.

## Acceptance criteria

- [x] Settings contains an Account/API Activation section consistent with the existing mobile UI.
- [x] User can enter, reveal/hide, activate and deactivate an OpenRouter key.
- [x] Key validation uses an authentication/key endpoint and does not generate a completion.
- [x] Invalid credentials and network/provider failures produce safe, useful status messages.
- [x] The full key is not rendered after activation and is not written to persistent storage, logs, URLs or caches.
- [x] Active credential is held in memory only and is unavailable after reload.
- [x] Deactivation clears the in-memory credential and updates UI status.
- [x] Module 03 can use the active credential without storing it.
- [x] Existing Module 01 navigation and Module 02 storage acceptance tests remain green.
- [x] Mocked API activation tests cover success, invalid key, network error, malformed response, deactivation and reload behavior.
- [x] Chromium UI acceptance verifies the account controls and no uncaught page errors.
- [x] `npm run check` and `npm test` pass in CI.
- [x] No real API key or paid provider call is used in automated tests.

## Implementation outline

- `src/account/credential-session.js`: in-memory credential lifecycle.
- `src/account/openrouter-key-validator.js`: non-generation credential validation client.
- `src/account/account-module.js`: application registration and integration with `app.apiClient`.
- Extend the existing Settings view with Account/API Activation UI.
- Add focused unit and browser tests.
- Update the service-worker shell cache version for new files.

## Merge and acceptance record

- PR #11: https://github.com/shaikirfan129/Ai-roleplay-bot/pull/11
- Squash merge commit: `63f700ec77d6600f37b95d10fc94ed46f83c393a`.
- Passing CI run: https://github.com/shaikirfan129/Ai-roleplay-bot/actions/runs/51695854786
- Tested head: `b2fbdc14bbad64fb21d222534aad0c52d8385974`.
- CI passed Chromium installation, JavaScript syntax checks, and all 51 Node/Chromium tests (51 passed, 0 failed).
- Real Chromium verified account activation with a mocked OpenRouter key-info response, masking/removal of the input after activation, no key in local/session storage, deactivation, and fresh-session behavior after reload.
- No real API key or model-generation request was used.
- Physical Android Chrome smoke test after deployment remains a user verification step; headless Chromium does not replace it.

## Security note for users

A key entered into this static PWA is available to the browser while active. Session-only storage reduces persistence risk but does not make the key secret from the running browser or page scripts. Do not use a high-privilege or high-balance key. Production-grade secret protection requires a trusted backend or a native secure-storage architecture with a clearly defined threat model.
