## Module 06 — Provider Manager

- Added an immutable provider registry with OpenRouter as the default and a custom OpenAI-compatible endpoint option.
- Added safe validation for provider IDs and endpoint URLs (HTTPS for remote endpoints; HTTP only for localhost).
- Persisted the selected provider and non-secret custom endpoint configuration through IndexedDB settings.
- Added a dedicated Provider Manager settings page while preserving the separate OpenRouter API and Model Manager pages and five-tab navigation.
- Kept credentials outside provider configuration and persistent storage; custom provider credential activation and generation remain unsupported and are explicitly labelled.
- Added provider manager unit coverage and real Chromium acceptance for provider selection, endpoint saving and persistence after reload.
- PR #14 squash-merged as `1b8f90ee41afbeb666d0033702f722c9ebcf432f`.
- Passing PR CI run #105: 67 tests passed, 0 failed; syntax checks passed.
- No live provider completion or paid API request was made.

## Unreleased — Module 05 Settings navigation correction

- Reworked Settings into a landing page with separate OpenRouter API and Model Manager pages.
- Added back navigation from both pages while preserving the five-item bottom navigation.
- Fixed the dedicated Model Manager page renderer and updated Chromium acceptance coverage for page separation.
- Merged PR #13 as `d947f2492952747052a37137d60601f784e1bfb5`.
- PR acceptance CI 51760886699 and post-merge main CI 51761163174 passed; GitHub Pages deployment 51761163177 succeeded.
- User confirmed the deployed Settings layout works on Android.

## Unreleased — Module 05 Model Manager

- Added the public OpenRouter chat-model catalogue for chat-completion-capable models, without requiring an API key or generating a completion.
- Added normalized model metadata, search by name/ID, context and modality details, and pricing display where supplied.
- Added explicit preferred-model selection persisted as a model ID only in existing IndexedDB settings.
- Added model manager settings UI, safe loading/error/empty states and refresh controls.
- Added model catalogue/service unit tests and Chromium selection/search/reload acceptance coverage.
- Merged PR #12 as `3e0f74b34793aa166c2f125aeba2f98e80723b86`; CI run 51743951714 passed all 58 tests.
- Updated the service-worker shell cache to v10.

## Unreleased — Module 04 Account & API Activation

- Added OpenRouter key validation through the non-generation `GET /api/v1/key` endpoint.
- Added in-memory, session-only credential activation and deactivation; keys are not persisted in browser storage.
- Added Account/API Activation controls to Settings with show/hide, safe status messages and security disclosure.
- Added mocked validator/session tests and Chromium activation, deactivation, storage non-persistence and reload tests.
- Updated the service-worker shell cache to v9.
- Automated acceptance passed: 51 tests, 0 failures (CI run 51695854786).

## 0.5.0 — Module 03 API foundation

- Completed and squash-merged PR #10 as `c4299fc69e01f7b0e8cc424b4d7533c74f538af7` after automated acceptance passed.
- Added request validation for HTTPS endpoints and generation parameters, caller cancellation and timeout handling, safe normalized errors, and protection against overriding authorization headers.
- CI passed mocked API tests alongside existing browser navigation and storage persistence tests.

- Added a provider-independent Fetch client with OpenRouter-compatible chat completions.
- Added runtime-only credential injection, request validation and normalized completion responses.
- Added typed authentication, rate-limit, provider, network and response errors; no automatic retries.
- Registered the API service as `app.apiClient` for future chat engines.
- Added mocked-fetch tests and Module 03 scope/acceptance documentation.
- Bumped the service-worker shell cache to v8.

## 0.4.0 — Module 02 storage foundation

- Merged PR #9 as `eb2e684b06c0159ffd9f84a6fbd7addd90e1083f` after all CI checks passed.
- Added IndexedDB CRUD, Blob round-trip, persistence-after-reload and UI-navigation acceptance coverage in headless Chromium.

- Added a versioned IndexedDB database and stores for characters, conversations, assets, settings and schema metadata.
- Added validated, schema-versioned character and conversation records.
- Added local asset Blob storage and settings persistence APIs.
- Registered the storage service during app startup and exposed it as `app.storage`.
- Added storage validation and unavailable-browser-storage tests.
- Bumped the service-worker shell cache to v7.

## 0.2.2 — Maintenance and connection cleanup

- Fixed the browser stylesheet loading path.
- Added local development and GitHub Pages base-path handling.
- Added GitHub Pages deep-link recovery.
- Added a PWA application icon.
- Improved route fallback behavior.
- Fixed roleplay-button click handling and drawer navigation.
- Escaped dynamic character text before rendering.
- Removed the external Google Fonts dependency.
- Improved service-worker cache versioning and asset checks.
- Added tests for imports, PWA assets, routes and UI rendering.

## 0.2.1 — Module 01 UI preview

- Added the responsive RoleForge UI shell and sample character catalogue.

## 0.2.0 — Module 00 foundation

- Added the browser entry point, core app, module registry, router and PWA shell.
