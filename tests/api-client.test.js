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


test("additional headers cannot override authorization or content type", async () => {
  let sentHeaders;
  const client = createProviderClient({
    fetchImpl: async (_url, options) => {
      sentHeaders = options.headers;
      return response({ choices: [{ message: { content: "ok" } }] });
    }
  });
  await client.createChatCompletion({
    apiKey: "actual-key",
    model: "m",
    messages: [{ role: "user", content: "x" }],
    headers: { Authorization: "Bearer injected", "Content-Type": "text/plain", "X-Title": "RoleForge" }
  });
  assert.equal(sentHeaders.Authorization, "Bearer actual-key");
  assert.equal(sentHeaders["Content-Type"], "application/json");
  assert.equal(sentHeaders["X-Title"], "RoleForge");
});

test("rejects insecure remote endpoints and invalid timeout configuration", () => {
  assert.throws(() => createProviderClient({ timeoutMs: 0 }), /positive finite number/);
  const client = createProviderClient({ fetchImpl: async () => response({}) });
  return assert.rejects(
    client.createChatCompletion({
      apiKey: "k", model: "m", endpoint: "http://remote.example/api",
      messages: [{ role: "user", content: "x" }]
    }),
    /HTTPS/
  );
});

test("provider server errors and malformed success responses are normalized", async () => {
  const unavailable = createProviderClient({
    fetchImpl: async () => response({}, { status: 503, ok: false })
  });
  await assert.rejects(
    unavailable.createChatCompletion({ apiKey: "k", model: "m", messages: [{ role: "user", content: "x" }] }),
    (error) => error.code === "API_PROVIDER_UNAVAILABLE" && error.retryable
  );

  const malformed = createProviderClient({ fetchImpl: async () => response({ choices: [] }) });
  await assert.rejects(
    malformed.createChatCompletion({ apiKey: "k", model: "m", messages: [{ role: "user", content: "x" }] }),
    (error) => error.code === "API_INVALID_RESPONSE"
  );
});

test("caller cancellation and request timeout are distinguished", async () => {
  const pendingFetch = (_url, { signal }) => new Promise((_resolve, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason), { once: true });
  });
  const client = createProviderClient({ fetchImpl: pendingFetch, timeoutMs: 1000 });
  const aborter = new AbortController();
  const cancelled = client.createChatCompletion({
    apiKey: "k", model: "m", messages: [{ role: "user", content: "x" }], signal: aborter.signal
  });
  aborter.abort();
  await assert.rejects(cancelled, (error) => error.code === "API_REQUEST_CANCELLED");

  const fastTimeout = createProviderClient({ fetchImpl: pendingFetch, timeoutMs: 10 });
  await assert.rejects(
    fastTimeout.createChatCompletion({ apiKey: "k", model: "m", messages: [{ role: "user", content: "x" }] }),
    (error) => error.code === "API_REQUEST_TIMEOUT"
  );
});

test("successful HTTP response with invalid JSON becomes a typed error", async () => {
  const client = createProviderClient({
    fetchImpl: async () => ({ ok: true, status: 200, json: async () => { throw new Error("bad json"); } })
  });
  await assert.rejects(
    client.createChatCompletion({ apiKey: "k", model: "m", messages: [{ role: "user", content: "x" }] }),
    (error) => error.code === "API_INVALID_RESPONSE"
  );
});


test("generation parameters are validated before network access", async () => {
  let calls = 0;
  const client = createProviderClient({ fetchImpl: async () => { calls += 1; return response({}); } });
  const base = { apiKey: "k", model: "m", messages: [{ role: "user", content: "x" }] };
  await assert.rejects(client.createChatCompletion({ ...base, temperature: 2.1 }), /Temperature/);
  await assert.rejects(client.createChatCompletion({ ...base, maxTokens: 0 }), /Maximum tokens/);
  await assert.rejects(client.createChatCompletion({ ...base, maxTokens: 1.5 }), /Maximum tokens/);
  assert.equal(calls, 0);
});

test("provider rejection details are surfaced without exposing request credentials", async () => {
  const client = createProviderClient({
    fetchImpl: async () => response({ error: { message: "sensitive-provider-detail" } }, { status: 400, ok: false })
  });
  await assert.rejects(
    client.createChatCompletion({ apiKey: "k", model: "m", messages: [{ role: "user", content: "x" }] }),
    (error) => error.code === "API_PROVIDER_REJECTED_REQUEST" &&
      error.message.includes("sensitive-provider-detail") && !error.message.includes("Bearer k")
  );
});


test("Fetch TypeError network failures are normalized instead of leaking raw errors", async () => {
  const client = createProviderClient({
    fetchImpl: async () => { throw new TypeError("Failed to fetch"); }
  });
  await assert.rejects(
    client.createChatCompletion({ apiKey: "k", model: "m", messages: [{ role: "user", content: "x" }] }),
    (error) => error.code === "API_NETWORK_ERROR" && error.name === "ApiRequestError"
  );
});


test("SSE streaming emits incremental tokens and returns the assembled completion", async () => {
  const encoder = new TextEncoder();
  const frames = [
    'data: {"id":"stream-1","model":"provider/model","choices":[{"delta":{"content":"Hello "}}]}\n\n',
    'data: {"choices":[{"delta":{"content":"world."}}]}\n\n',
    'data: [DONE]\n\n'
  ];
  const body = new ReadableStream({
    start(controller) {
      for (const frame of frames) controller.enqueue(encoder.encode(frame));
      controller.close();
    }
  });
  const client = createProviderClient({
    fetchImpl: async (_url, options) => {
      assert.equal(JSON.parse(options.body).stream, true);
      return { ok: true, status: 200, body };
    }
  });
  const tokens = [];
  const result = await client.createChatCompletion({
    apiKey: "runtime-only", model: "provider/model",
    messages: [{ role: "user", content: "Say hello" }],
    stream: true, onToken: token => tokens.push(token)
  });
  assert.deepEqual(tokens, ["Hello ", "world."]);
  assert.equal(result.content, "Hello world.");
  assert.equal(result.id, "stream-1");
});


test("OpenRouter 401, 402 and 404 errors explain the actual failure and redact credentials", async () => {
  const base = { apiKey: "sk-or-v1-" + "a".repeat(64), model: "test/free", messages: [{ role: "user", content: "Hi" }] };
  for (const [status, code, expected] of [
    [401, "API_AUTHENTICATION_FAILED", "authentication or access"],
    [402, "API_INSUFFICIENT_CREDITS", "insufficient credits"],
    [404, "API_MODEL_UNAVAILABLE", "could not find the selected model"]
  ]) {
    const client = createProviderClient({
      fetchImpl: async () => response({ error: { message: "Request rejected for sk-or-v1-" + "a".repeat(64) } }, { status, ok: false })
    });
    await assert.rejects(client.createChatCompletion(base), error =>
      error.code === code && error.status === status &&
      error.message.toLowerCase().includes(expected) &&
      !error.message.includes("sk-or-v1-")
    );
  }
});

test("streaming HTTP errors use the same actionable OpenRouter diagnostics", async () => {
  const client = createProviderClient({
    fetchImpl: async () => response({ error: { message: "No credits remaining" } }, { status: 402, ok: false })
  });
  await assert.rejects(
    client.createChatCompletion({ apiKey: "k", model: "test/free", messages: [{ role: "user", content: "Hi" }], stream: true }),
    error => error.code === "API_INSUFFICIENT_CREDITS" && error.message.includes("No credits remaining")
  );
});
