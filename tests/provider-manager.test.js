import test from "node:test";
import assert from "node:assert/strict";
import { BUILT_IN_PROVIDERS, PROVIDER_SETTING, createProviderManager } from "../src/providers/provider-manager.js";
import { createProviderModule } from "../src/providers/provider-module.js";

function createStorage(seed = new Map()) {
  return {
    values: seed,
    async getSetting(key) { return this.values.get(key); },
    async setSetting(key, value) { this.values.set(key, structuredClone(value)); }
  };
}

test("provider registry is immutable and includes OpenRouter plus custom OpenAI-compatible", () => {
  assert.equal(Object.isFrozen(BUILT_IN_PROVIDERS), true);
  assert.deepEqual(BUILT_IN_PROVIDERS.map((item) => item.id), ["openrouter", "custom-openai-compatible"]);
  assert.equal(BUILT_IN_PROVIDERS[0].endpoint, "https://openrouter.ai/api/v1/chat/completions");
});

test("provider manager defaults to OpenRouter and returns its endpoint", async () => {
  const manager = createProviderManager({ storage: createStorage() });
  await manager.initialize();
  assert.equal(manager.configuration.providerId, "openrouter");
  assert.equal(manager.selectedProvider.name, "OpenRouter");
  assert.deepEqual(manager.getRequestOptions(), { endpoint: BUILT_IN_PROVIDERS[0].endpoint });
  assert.equal(manager.isGenerationReady, true);
});

test("provider selection persists only non-secret configuration", async () => {
  const storage = createStorage();
  const manager = createProviderManager({ storage });
  await manager.initialize();
  await manager.select("custom-openai-compatible");
  await manager.setCustomEndpoint("https://api.example.test/v1/chat/completions");
  assert.deepEqual(storage.values.get(PROVIDER_SETTING), {
    providerId: "custom-openai-compatible",
    customEndpoint: "https://api.example.test/v1/chat/completions"
  });
  assert.equal(JSON.stringify([...storage.values.values()]).includes("sk-or-v1"), false);
  assert.equal(manager.isGenerationReady, false);
  assert.throws(() => manager.getRequestOptions(), /credential activation is not available yet/);
});

test("provider manager rejects invalid, insecure and credential-bearing endpoint URLs", async () => {
  const manager = createProviderManager({ storage: createStorage() });
  await manager.initialize();
  await assert.rejects(manager.setCustomEndpoint("http://remote.example/v1/chat/completions"), /HTTPS/);
  await assert.rejects(manager.setCustomEndpoint("https://user:pass@example.test/v1/chat/completions"), /must not contain credentials/);
  await assert.rejects(manager.setCustomEndpoint("not-a-url"), /valid provider endpoint/);
  await manager.setCustomEndpoint("http://localhost:3000/v1/chat/completions");
  assert.match(manager.configuration.customEndpoint, /^http:\/\/localhost:3000/);
});

test("invalid saved provider configuration safely falls back to OpenRouter", async () => {
  const storage = createStorage(new Map([[PROVIDER_SETTING, { providerId: "custom-openai-compatible", customEndpoint: "http://remote.example" }]]));
  const manager = createProviderManager({ storage });
  await manager.initialize();
  assert.equal(manager.configuration.providerId, "openrouter");
  assert.equal(manager.configuration.customEndpoint, "");
});

test("unknown provider IDs are rejected", async () => {
  const manager = createProviderManager({ storage: createStorage() });
  await manager.initialize();
  await assert.rejects(manager.select("made-up-provider"), /supported provider/);
});

test("provider module initializes and exposes app.providerManager", async () => {
  const app = {
    storage: createStorage(),
    setProviderManager(value) { this.providerManager = value; }
  };
  const module = createProviderModule();
  await module.init({ app });
  assert.equal(app.providerManager.selectedProvider.id, "openrouter");
});
