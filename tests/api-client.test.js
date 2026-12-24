import test from "node:test";
import assert from "node:assert/strict";
import { createProviderClient, OPENROUTER_PROVIDER } from "../src/api/provider-client.js";
import { ApiRequestError } from "../src/api/api-errors.js";
import { createApiModule } from "../src/api/api-module.js";

function response(payload, { status = 200, ok = status < 400 } = {}) {
  return { ok, status, json: async () => payload };
}

test("OpenRouter-compatible request sends model, messages and runtime-only bearer key", async () => {
  let request;
  const client = createProviderClient({
    fetchImpl: async (url, options) => {
      request = { url, options };
      return response({
        id: "completion-1",
        model: "provider/model",
        choices: [{ message: { content: "Hello from the provider." } }],
        usage: { total_tokens: 12 }
      });
    }
  });

  const result = await client.createChatCompletion({
    apiKey: "runtime-secret",
    model: "provider/model",
    messages: [{ role: "user", content: "Hello" }]
  });

  assert.equal(request.url, OPENROUTER_PROVIDER.endpoint);
  assert.equal(request.options.method, "POST");
  assert.equal(request.options.headers.Authorization, "Bearer runtime-secret");
  assert.deepEqual(JSON.parse(request.options.body), {
    model: "provider/model",
    messages: [{ role: "user", content: "Hello" }]
  });
  assert.equal(result.content, "Hello from the provider.");
  assert.equal(result.usage.total_tokens, 12);
});

test("provider endpoint can be replaced without changing request handling", async () => {
  let requestedUrl = "";
  const client = createProviderClient({
    fetchImpl: async (url) => {
      requestedUrl = url;
      return response({ choices: [{ message: { content: "ok" } }] });
    }
  });
  await client.createChatCompletion({
    endpoint: "https://example-provider.test/v1/chat/completions",
    apiKey: "temporary",
    model: "test-model",
    messages: [{ role: "user", content: "test" }]
  });
  assert.equal(requestedUrl, "https://example-provider.test/v1/chat/completions");
});

test("invalid credentials, model and messages fail before network access", async () => {
  let calls = 0;
  const client = createProviderClient({ fetchImpl: async () => { calls += 1; } });
  await assert.rejects(client.createChatCompletion({ model: "m", messages: [{ role: "user", content: "x" }] }), /API key/);
  await assert.rejects(client.createChatCompletion({ apiKey: "k", model: " ", messages: [{ role: "user", content: "x" }] }), /Model/);
  await assert.rejects(client.createChatCompletion({ apiKey: "k", model: "m", messages: [{ role: "tool", content: "x" }] }), /supported role/);
  assert.equal(calls, 0);
});

test("provider authentication and rate-limit responses become typed safe errors", async () => {
  const unauthorized = createProviderClient({ fetchImpl: async () => response({}, { status: 401, ok: false }) });
  await assert.rejects(
    unauthorized.createChatCompletion({ apiKey: "k", model: "m", messages: [{ role: "user", content: "x" }] }),
    (error) => error instanceof ApiRequestError && error.code === "API_AUTHENTICATION_FAILED"
  );

  const limited = createProviderClient({ fetchImpl: async () => response({}, { status: 429, ok: false }) });
  await assert.rejects(
    limited.createChatCompletion({ apiKey: "k", model: "m", messages: [{ role: "user", content: "x" }] }),
    (error) => error.code === "API_RATE_LIMITED" && error.retryable === true
  );
});

test("network failures are normalized without exposing request credentials", async () => {
  const client = createProviderClient({
    fetchImpl: async () => { throw new Error("socket failed"); }
  });
  await assert.rejects(
    client.createChatCompletion({ apiKey: "do-not-leak", model: "m", messages: [{ role: "user", content: "x" }] }),
    (error) => error.code === "API_NETWORK_ERROR" && !error.message.includes("do-not-leak")
  );
});

test("API module exposes a provider client without persisting credentials", () => {
  const module = createApiModule({ fetchImpl: async () => response({ choices: [{ message: { content: "ok" } }] }) });
  const app = { setApiClient(client) { this.apiClient = client; } };
  module.init({ app });
  assert.equal(typeof app.apiClient.createChatCompletion, "function");
});
