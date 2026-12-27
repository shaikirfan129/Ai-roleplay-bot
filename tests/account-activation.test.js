import test from "node:test";
import assert from "node:assert/strict";
import { createCredentialSession } from "../src/account/credential-session.js";
import { createAccountModule } from "../src/account/account-module.js";

const dummyKey = "roleforge-dummy-key-for-mocked-tests";

function memoryStorage() {
  const records = new Map();
  return {
    records,
    async saveCredential(id, value) { records.set(id, value); },
    async getCredential(id) { return records.get(id); },
    async deleteCredential(id) { records.delete(id); }
  };
}

test("StoryForge pattern: dummy key saves, reads back, restores after restart, and removes", async () => {
  const storage = memoryStorage();
  let receivedAuthorization = "";
  const apiClient = {
    async createChatCompletion(options) {
      receivedAuthorization = "Bearer " + options.apiKey;
      return { content: "Mocked answer" };
    }
  };

  const first = createCredentialSession({ apiClient, storage });
  assert.equal(first.status.active, false);
  await first.activate("  " + dummyKey + "  ");
  assert.equal(first.status.active, true);
  assert.equal(await storage.getCredential("openrouter-api-key"), dummyKey);

  const restarted = createCredentialSession({ apiClient, storage });
  await restarted.initialize();
  assert.equal(restarted.status.active, true);
  const result = await restarted.createChatCompletion({
    model: "test/mock:free",
    messages: [{ role: "user", content: "Hello" }]
  });
  assert.equal(result.content, "Mocked answer");
  assert.equal(receivedAuthorization, "Bearer " + dummyKey);

  await restarted.deactivate();
  assert.equal(await storage.getCredential("openrouter-api-key"), undefined);
  assert.equal(restarted.status.active, false);
  await assert.rejects(restarted.createChatCompletion({}), error => error.code === "ACCOUNT_NOT_ACTIVE");
});

test("key is re-read from persistent storage for each chat request", async () => {
  const storage = memoryStorage();
  const received = [];
  const session = createCredentialSession({
    storage,
    apiClient: { async createChatCompletion(options) { received.push(options.apiKey); return { content: "ok" }; } }
  });
  await session.activate(dummyKey);
  await storage.saveCredential("openrouter-api-key", "replacement-dummy-key");
  await session.createChatCompletion({ model: "test/mock:free", messages: [{ role: "user", content: "Hi" }] });
  assert.deepEqual(received, ["replacement-dummy-key"]);
});

test("native runtime refuses insecure browser fallback when native bridge is missing", async () => {
  const storage = memoryStorage();
  const platformRef = { Capacitor: { isNativePlatform: () => true } };
  const session = createCredentialSession({ storage, platformRef });
  await assert.rejects(session.activate(dummyKey), error => error.code === "ACCOUNT_NATIVE_STORAGE_UNAVAILABLE");
  assert.equal(storage.records.size, 0);
});

test("native runtime delegates get, set and remove to the secure bridge", async () => {
  const records = new Map();
  const platformRef = {
    Capacitor: { isNativePlatform: () => true },
    RoleForgeSecureStorage: {
      async get(key) { return records.get(key) || ""; },
      async set(key, value) { records.set(key, value); },
      async remove(key) { records.delete(key); }
    }
  };
  const session = createCredentialSession({ storage: memoryStorage(), platformRef,
    apiClient: { async createChatCompletion(options) { return { receivedKey: options.apiKey }; } }
  });
  await session.activate(dummyKey);
  const restarted = createCredentialSession({ storage: memoryStorage(), platformRef });
  await restarted.initialize();
  assert.equal(restarted.status.active, true);
  await restarted.deactivate();
  assert.equal(records.has("openrouter-api-key"), false);
});

test("account module restores credentials before registering the account service", async () => {
  const storage = memoryStorage();
  await storage.saveCredential("openrouter-api-key", dummyKey);
  const app = {
    apiClient: { createChatCompletion() {} },
    storage,
    setAccountActivation(service) { this.accountActivation = service; }
  };
  const module = createAccountModule();
  await module.init({ app });
  assert.equal(app.accountActivation.status.active, true);
});

test("repeated dummy-key activation, reload, request and removal cycles remain stable", async () => {
  const storage = memoryStorage();
  const authorizations = [];
  const apiClient = { async createChatCompletion(options) {
    authorizations.push("Bearer " + options.apiKey);
    return { content: "dummy response" };
  }};
  for (let cycle = 0; cycle < 25; cycle += 1) {
    const writer = createCredentialSession({ storage, apiClient });
    await writer.activate("dummy-cycle-" + cycle);
    const afterReload = createCredentialSession({ storage, apiClient });
    await afterReload.initialize();
    assert.equal(afterReload.status.active, true);
    const response = await afterReload.createChatCompletion({
      model: "mock/free",
      messages: [{ role: "user", content: "cycle " + cycle }]
    });
    assert.equal(response.content, "dummy response");
    assert.equal(authorizations.at(-1), "Bearer dummy-cycle-" + cycle);
    await afterReload.deactivate();
    assert.equal(await storage.getCredential("openrouter-api-key"), undefined);
  }
  assert.equal(authorizations.length, 25);
});
