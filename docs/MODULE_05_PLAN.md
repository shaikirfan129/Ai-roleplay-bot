# Module 05 — Model Manager

**Status:** Complete — PR #12 merged; follow-up Settings redesign PR #13 merged, CI/deployment passed and user confirmed Android behavior
**Branch:** `module-05-model-manager`
**Prerequisites:** Modules 00–04.

## Goal

Provide a usable model catalogue and model-selection experience for RoleForge while preserving the existing UI, account activation, API client and local storage interfaces.

## Scope

1. Fetch the public OpenRouter model catalogue from `GET https://openrouter.ai/api/v1/models`; catalogue browsing must not require an API key and must not trigger a model-generation request.
2. Normalize and validate model records into a small, stable RoleForge model shape. Ignore malformed records and safely handle optional metadata.
3. Show model name, provider/model ID, context length, supported input/output modalities when available, and pricing metadata when available. Do not invent or estimate missing values.
4. Add search by model name or ID and a clear selected-model state.
5. Let the user select a model and persist only the selected model ID using the existing `app.storage` settings API. Never persist API credentials.
6. Expose the model manager as `app.modelManager`, with catalogue refresh, list/search, selected-model read and selection methods.
7. Keep selection independent from the active API credential. Browsing and selecting models must work while disconnected; generation remains unavailable until Module 04 activation.
8. Provide a Settings landing page with separate OpenRouter API and Model Manager destinations. Each destination opens its own page with back navigation; preserve the five-tab bottom navigation.
9. Use request cancellation/timeout and normalized safe errors. Do not automatically retry provider requests.
10. Add unit and real Chromium acceptance tests with mocked OpenRouter responses.

## Explicit exclusions

- Provider management UI (Module 06).
- Normal chat and roleplay engines (Modules 07–08).
- Sending model-generation requests, streaming, usage tracking, automatic model switching or credit-based fallback.
- Cloud sync, backend services, account registration or credential persistence.
- Model-specific prompt tuning or generation controls.

## Integration contract

- Consume `app.storage` for the selected model ID only.
- Consume Module 03's API client only where needed; do not change its completion contract.
- Consume `app.accountActivation` for future generation access, but do not expose the API key or couple catalogue browsing to activation.
- Register before the UI module and expose the service through `app.modelManager`.

## Acceptance criteria

- [x] Public catalogue loads without an activated key and without a completion request.
- [x] Valid catalogue records normalize; malformed records are skipped safely.
- [x] Search matches model name and model ID.
- [x] Selection is explicit and reflected in the UI.
- [x] Selected model ID survives reload through the existing settings store.
- [x] Missing/invalid saved model selection is handled safely.
- [x] Loading, empty, error and disconnected-account states are clear and accessible.
- [x] No credentials are stored or exposed by the model manager.
- [x] Only model IDs explicitly ending in `:free` qualify as free; a zero price alone is insufficient.
- [x] Existing account activation and Modules 01–03 behavior remain intact.
- [x] Unit tests, browser tests, syntax checks and CI pass.
- [x] No real model-generation request or paid request is used in acceptance tests.

## Security and cost notes

The model catalogue is public metadata. It is separate from user credentials. Selecting a model does not send a paid request. Any future generation request must go through the active Module 04 credential session and the Module 03 API client.

## Merge record

- Module 05 implementation PR #12: squash merge `3e0f74b34793aa166c2f125aeba2f98e80723b86`; acceptance CI [51743951714](https://github.com/shaikirfan129/Ai-roleplay-bot/actions/runs/51743951714), 58 tests passed.
- Settings page separation PR #13: squash merge `d947f2492952747052a37137d60601f784e1bfb5`.
- PR acceptance CI [51760886699](https://github.com/shaikirfan129/Ai-roleplay-bot/actions/runs/51760886699) passed.
- Post-merge main CI [51761163174](https://github.com/shaikirfan129/Ai-roleplay-bot/actions/runs/51761163174) passed.
- GitHub Pages deployment [51761163177](https://github.com/shaikirfan129/Ai-roleplay-bot/actions/runs/51761163177) succeeded.
- User confirmed the deployed separate Settings pages work on Android.

## Follow-up UI acceptance

- [x] Settings landing page contains separate OpenRouter API and Model Manager destinations.
- [x] API page contains API-key controls without the model catalogue.
- [x] Model Manager page contains catalogue/search/selection without API-key controls.
- [x] Back navigation returns to Settings; five-tab bottom navigation remains intact.
- [x] User verified the deployed layout on Android.


## Free-tier eligibility correction — PR #19

- PR #19: https://github.com/shaikirfan129/Ai-roleplay-bot/pull/19
- Squash merge: `4f637629b15bf7d28e13559d8bc26c8d2115f972`.
- Corrected eligibility: only OpenRouter model IDs ending in `:free` are listed/selectable. A model with zero listed prices but no `:free` suffix is excluded.
- Updated UI copy and pricing disclaimer to distinguish model context capacity from pricing and free-tier eligibility.
- Added unit and Chromium regression coverage for unmarked zero-priced models.
- Updated service-worker cache to `roleforge-shell-v17`.
- PR acceptance CI run #155 passed (syntax checks and core tests, including Chromium).
- Post-merge main CI and GitHub Pages deployment are running; record their final results after completion.
