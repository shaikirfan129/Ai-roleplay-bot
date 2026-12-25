# Module 06 — Provider Manager

**Status:** In progress — implementation on feature branch
**Branch:** `module-06-provider-manager`
**Prerequisites:** Modules 00–05.

## Goal

Add a provider-management layer that describes supported API providers, lets the user choose the active provider, and stores non-secret provider configuration without breaking the existing API client, account activation or model manager contracts.

## Initial supported scope

1. Introduce a provider registry with a built-in OpenRouter provider and a clearly identified custom OpenAI-compatible provider option.
2. Validate provider IDs, labels and HTTPS endpoint URLs. Permit HTTP only for localhost development/testing.
3. Manage the selected provider and its non-secret endpoint configuration through the existing IndexedDB settings service.
4. Keep credentials out of the provider manager and out of persistent storage. The existing Module 04 OpenRouter credential session remains the only activated credential path in this module's first increment.
5. Preserve the existing OpenRouter default behavior and ensure the API client can receive a selected provider endpoint without changing its completion contract.
6. Add a dedicated Provider Manager page reachable from the Settings landing page; preserve separate OpenRouter API and Model Manager pages and the five-tab bottom navigation.
7. Clearly label custom provider configuration as endpoint configuration only until a compatible credential-validation/activation flow is implemented; do not imply it is connected or usable for generation.
8. Add unit and real Chromium acceptance tests using mocked data; no live provider or paid completion requests.

## Explicit exclusions

- Persisting API keys, tokens or secrets.
- Claiming arbitrary provider compatibility where the API is not OpenAI Chat Completions-compatible.
- Provider-specific OAuth, billing, usage, routing or failover.
- Automatic model switching or fallback.
- Chat/roleplay engines (Modules 07–08).
- Changing Module 03's `app.apiClient.createChatCompletion()`, Module 04's `app.accountActivation` or Module 05's `app.modelManager` public contracts.

## Security and cost rules

- Provider IDs and endpoint URLs are configuration, not credentials.
- Never persist or log secrets.
- Enforce HTTPS for remote endpoints; allow HTTP only for localhost.
- Never send a generation request during provider setup or selection.
- Do not automatically retry or silently switch providers.
- Make unsupported/inactive custom-provider status explicit.

## Acceptance criteria

- [ ] Provider registry exposes immutable built-in provider definitions.
- [ ] Provider Manager validates provider configuration and endpoint URLs.
- [ ] Selected provider and non-secret custom endpoint configuration persist through IndexedDB.
- [ ] Invalid saved provider settings fall back safely to OpenRouter.
- [ ] API client can use selected provider endpoint without changing its completion contract.
- [ ] OpenRouter remains the default and existing Module 04 activation still works.
- [ ] UI exposes a dedicated Provider Manager page and accurately communicates custom-provider limitations.
- [ ] Settings API and Model Manager remain separate and functional.
- [ ] No API credentials are persisted.
- [ ] Unit, browser, syntax and CI acceptance pass.
- [ ] No real generation request or paid API request is used.

## Integration contract

- Provider Manager is exposed as `app.providerManager`.
- It consumes `app.storage` for non-secret provider settings.
- It does not replace `app.apiClient`, `app.accountActivation` or `app.modelManager`.
- Module initialization order: storage → API → account activation → model manager → provider manager → UI.

## Merge record

Pending implementation and acceptance.
