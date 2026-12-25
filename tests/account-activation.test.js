import test from "node:test";
import assert from "node:assert/strict";
import { createCredentialSession } from "../src/account/credential-session.js";
import { createOpenRouterKeyValidator } from "../src/account/openrouter-key-validator.js";
import { createAccountModule } from "../src/account/account-module.js";

const key = `sk-or-v1-${"a".repeat(64)}`;
const jsonResponse = (data, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => data });

test("key validator calls only the non-generation key information endpoint", async () => {
  let request;
  const validate = createOpenRouterKeyValidator({ fetchImpl: async (url, options) => {
    request = { url, options };
    return jsonResponse({ data: { label: "RoleForge test", limit: 5, limit_remaining: 4.5 } });
  }});
  const result = await validate(key);
  assert.equal(request.url, "https://openrouter.ai/api/v1/key");
  assert.equal(request.options.method, "GET");
  assert.equal(request.options.headers.Authorization, `Bearer ${key}`);
  assert.equal(request.options.cache, "no-store");
  assert.deepEqual(result, { valid: true, label: "RoleForge test", limit: 5, limitRemaining: 4.5 });
});

test("validator normalizes invalid credentials, rate limits, network and malformed payloads", async () => {
  for (const [status, code] of [[401, "ACCOUNT_KEY_REJECTED"], [429, "ACCOUNT_RATE_LIMITED"], [503, "ACCOUNT_PROVIDER_ERROR"]]) {
    const validate = createOpenRouterKeyValidator({ fetchImpl: async () => jsonResponse({}, status) });
    await assert.rejects(validate(key), error => error.code === code);
  }
  const network = createOpenRouterKeyValidator({ fetchImpl: async () => { throw new TypeError("offline"); } });
  await assert.rejects(network(key), error => error.code === "ACCOUNT_NETWORK_ERROR");
  const malformed = createOpenRouterKeyValidator({ fetchImpl: async () => jsonResponse({ nope: true }) });
  await assert.rejects(malformed(key), error => error.code === "ACCOUNT_INVALID_RESPONSE");
});

test("session activation validates format, never exposes key and deactivation clears it", async () => {
  let validatedKey = "";
  const session = createCredentialSession({
    validator: async value => { validatedKey = value; return { valid: true, label: "Test key", limit: 10, limitRemaining: 9 }; },
    apiClient: { createChatCompletion: async options => ({ content: "ok", receivedKey: options.apiKey }) }
  });
  assert.deepEqual(session.status, { active: false, label: "", limit: null, limitRemaining: null });
  await assert.rejects(session.activate("not-a-key"), error => error.code === "ACCOUNT_INVALID_KEY_FORMAT");
  await session.activate(key);
  assert.equal(validatedKey, key);
  assert.deepEqual(session.status, { active: true, label: "Test key", limit: 10, limitRemaining: 9 });
  const completion = await session.createChatCompletion({ model: "test", messages: [{ role: "user", content: "hello" }] });
  assert.equal(completion.receivedKey, key);
  assert.equal(session.status.active, true);
  session.deactivate();
  assert.deepEqual(session.status, { active: false, label: "", limit: null, limitRemaining: null });
  await assert.rejects(session.createChatCompletion({}), error => error.code === "ACCOUNT_NOT_ACTIVE");
});

test("failed validation never activates or retains a credential", async () => {
  const session = createCredentialSession({ validator: async () => { throw new Error("rejected"); } });
  await assert.rejects(session.activate(key));
  assert.equal(session.status.active, false);
});

test("account module registers activation service after API client is ready", () => {
  const app = { apiClient: { createChatCompletion() {} }, setAccountActivation(service) { this.accountActivation = service; } };
  const module = createAccountModule({ fetchImpl: async () => jsonResponse({ data: {} }) });
  module.init({ app });
  assert.equal(typeof app.accountActivation.activate, "function");
});
