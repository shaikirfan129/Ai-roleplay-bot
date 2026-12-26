import test from "node:test";
import assert from "node:assert/strict";
import { createModelCatalogClient, normalizeModel, normalizeModelCatalog } from "../src/models/model-catalog.js";
import { createModelManager, SELECTED_MODEL_SETTING } from "../src/models/model-manager.js";
import { createModelModule } from "../src/models/model-module.js";

const sample = {
  id: "openai/gpt-test:free",
  name: "GPT Test",
  description: "A test chat model",
  context_length: 128000,
  architecture: { input_modalities: ["text", "image"], output_modalities: ["text"] },
  pricing: { prompt: "0", completion: "0" },
  supported_parameters: ["tools"]
};
const response = (payload, status = 200) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => payload
});

test("model normalization validates required fields and safely maps optional metadata", () => {
  const model = normalizeModel(sample);
  assert.equal(model.id, sample.id);
  assert.equal(model.name, sample.name);
  assert.equal(model.contextLength, 128000);
  assert.deepEqual(model.inputModalities, ["text", "image"]);
  assert.equal(model.promptPrice, 0);
  assert.equal(model.supportsTools, true);
  assert.equal(normalizeModel({ id: "missing-name" }), null);
  assert.equal(normalizeModel({ id: "bad", name: "Bad", context_length: -1 }).contextLength, null);
});

test("catalog normalizer skips malformed rows and rejects malformed payloads", () => {
  assert.equal(normalizeModelCatalog({ data: [sample, null, { id: "missing-name" }] }).length, 1);
  assert.throws(() => normalizeModelCatalog({ models: [] }), /invalid response/);
});

test("catalog client uses public GET without authorization and returns normalized models", async () => {
  let request;
  const client = createModelCatalogClient({
    endpoint: "https://catalog.example/models",
    fetchImpl: async (url, options) => {
      request = { url, options };
      return response({ data: [sample] });
    }
  });
  const models = await client.list();
  assert.equal(request.url, "https://catalog.example/models");
  assert.equal(request.options.method, "GET");
  assert.equal(request.options.headers.Authorization, undefined);
  assert.equal(models[0].id, sample.id);
});

test("catalog client normalizes HTTP, invalid JSON and network failures", async () => {
  const failed = createModelCatalogClient({ fetchImpl: async () => response({}, 503) });
  await assert.rejects(failed.list(), (error) => error.code === "MODEL_CATALOG_REQUEST_FAILED");
  const malformed = createModelCatalogClient({ fetchImpl: async () => ({ ok: true, status: 200, json: async () => { throw new Error("bad"); } }) });
  await assert.rejects(malformed.list(), (error) => error.code === "MODEL_CATALOG_INVALID_RESPONSE");
  const network = createModelCatalogClient({ fetchImpl: async () => { throw new Error("offline"); } });
  await assert.rejects(network.list(), (error) => error.code === "MODEL_CATALOG_NETWORK_ERROR");
});

test("model manager excludes paid models, auto-selects a free model and persists only its ID", async () => {
  const settings = new Map();
  const storage = {
    async getSetting(key) { return settings.get(key); },
    async setSetting(key, value) { settings.set(key, value); },
    async deleteSetting(key) { settings.delete(key); }
  };
  const manager = createModelManager({ storage, catalogClient: { async list() { return [normalizeModel({ ...sample, id: "paid/model", pricing: { prompt: "0.00001", completion: "0.00002" } }), normalizeModel(sample), normalizeModel({ ...sample, id: "google/gemini-test:free", name: "Gemini Test" }), normalizeModel({ ...sample, id: "google/zero-price-unmarked", name: "Zero Price but Not Free" })]; } } });
  await manager.initialize();
  await manager.refresh();
  assert.equal(manager.search("paid/model").length, 0);
  assert.equal(manager.search("zero-price-unmarked").length, 0);
  assert.equal(manager.search("GEMINI")[0].id, "google/gemini-test:free");
  assert.equal(manager.selectedModelId, "openai/gpt-test:free");
  assert.equal(manager.search("openai/gpt").length, 1);
  await manager.select("openai/gpt-test:free");
  assert.equal(manager.selectedModel.name, "GPT Test");
  assert.equal(settings.get(SELECTED_MODEL_SETTING), "openai/gpt-test:free");
  assert.equal([...settings.values()].includes("sk-or-v1-secret"), false);
  await assert.rejects(manager.select("not-in-catalog"), (error) => error.code === "MODEL_SELECTION_INVALID");
  const nextSession = createModelManager({ storage, catalogClient: { async list() { return [normalizeModel(sample)]; } } });
  await nextSession.initialize();
  assert.equal(nextSession.selectedModelId, "openai/gpt-test:free");
  await nextSession.refresh();
  assert.equal(nextSession.selectedModel.id, "openai/gpt-test:free");
  await nextSession.clearSelection();
  assert.equal(settings.has(SELECTED_MODEL_SETTING), false);
});

test("model module initializes after storage and exposes app.modelManager", async () => {
  const settings = new Map();
  const app = {
    storage: {
      async getSetting(key) { return settings.get(key); },
      async setSetting(key, value) { settings.set(key, value); }
    },
    setModelManager(value) { this.modelManager = value; }
  };
  const module = createModelModule({ catalogClient: { async list() { return []; } } });
  await module.init({ app });
  assert.equal(typeof app.modelManager.refresh, "function");
});
