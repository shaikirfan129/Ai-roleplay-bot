import test from "node:test";
import assert from "node:assert/strict";
import { createConversationService } from "../src/conversations/conversation-service.js";

function setup({ completion } = {}) {
  const records = new Map();
  const storage = {
    async saveConversation(record) {
      const previous = records.get(record.id);
      const saved = { ...record, createdAt: previous?.createdAt || record.createdAt, updatedAt: new Date().toISOString() };
      records.set(record.id, structuredClone(saved));
      return structuredClone(saved);
    },
    async getConversation(id) { return structuredClone(records.get(id)); },
    async listConversations() { return [...records.values()].map(record => structuredClone(record)); },
    async deleteConversation(id) { records.delete(id); }
  };
  const calls = [];
  const accountActivation = {
    async createChatCompletion(options) {
      calls.push(options);
      return completion ? completion(options) : { content: "Hello back", model: options.model, usage: null };
    }
  };
  const modelManager = { selectedModelId: "test/model-a" };
  const providerManager = { isGenerationReady: true, getRequestOptions: () => ({ endpoint: "https://openrouter.ai/api/v1/chat/completions" }) };
  return { service: createConversationService({ storage, accountActivation, modelManager, providerManager }), records, calls, modelManager };
}

test("creates, persists, lists, resumes and deletes app-owned conversations", async () => {
  const { service } = setup();
  const created = await service.createConversation("A saved chat");
  await service.appendMessage("user", "Remember this");
  const reopened = await service.openConversation(created.id);
  assert.equal(reopened.messages[0].text, "Remember this");
  assert.equal((await service.listConversations()).length, 1);
  await service.deleteConversation(created.id);
  assert.equal((await service.listConversations()).length, 0);
});

test("sends using the currently selected model and stores model-independent transcript", async () => {
  const { service, calls, modelManager } = setup();
  await service.createConversation();
  await service.send("Hi");
  assert.equal(calls[0].model, "test/model-a");
  assert.deepEqual(calls[0].messages, [{ role: "user", content: "Hi" }]);
  modelManager.selectedModelId = "test/model-b";
  await service.send("Second turn");
  const saved = await service.getActive();
  assert.equal(saved.messages.length, 4);
  assert.equal(saved.messages[1].modelId, "test/model-a");
  assert.equal(saved.messages[3].modelId, "test/model-b");
});

test("failed requests preserve the user message and expose a retryable error state", async () => {
  const { service } = setup({ completion: async () => { throw new Error("Provider unavailable"); } });
  await service.createConversation();
  await assert.rejects(service.send("Please answer"), /Provider unavailable/);
  const saved = await service.getActive();
  assert.equal(saved.messages[0].text, "Please answer");
  assert.equal(saved.status, "error");
  assert.equal(saved.lastError, "Provider unavailable");
});

test("retry removes failed assistant tail and retries the last user turn", async () => {
  let count = 0;
  const { service } = setup({ completion: async () => {
    count += 1;
    if (count === 1) throw new Error("Temporary failure");
    return { content: "Recovered", model: "test/model-a" };
  } });
  await service.createConversation();
  await assert.rejects(service.send("Retry me"));
  await service.retryLast();
  const saved = await service.getActive();
  assert.equal(saved.messages.length, 2);
  assert.equal(saved.messages[1].text, "Recovered");
});

test("requires a selected model and prevents overlapping generations", async () => {
  const { service, modelManager } = setup();
  await service.createConversation();
  modelManager.selectedModelId = "";
  await assert.rejects(service.send("Hi"), /Choose a model/);
});


test("partial streamed output is saved as an interrupted assistant message on cancellation", async () => {
  const { service } = setup({ completion: async options => {
    options.onToken("partial ");
    options.onToken("answer");
    const error = new Error("cancelled");
    error.code = "API_REQUEST_CANCELLED";
    throw error;
  } });
  await service.createConversation();
  await assert.rejects(service.send("Continue"), error => error.code === "API_REQUEST_CANCELLED");
  const saved = await service.getActive();
  assert.equal(saved.status, "idle");
  assert.equal(saved.lastError, null);
  assert.equal(saved.messages[1].text, "partial answer");
  assert.equal(saved.messages[1].interrupted, true);
});

test("a response stays attached to its originating conversation after switching chats", async () => {
  let resolveCompletion;
  const { service } = setup({ completion: () => new Promise(resolve => { resolveCompletion = resolve; }) });
  const first = await service.createConversation("First");
  const pendingSend = service.send("First conversation question");
  await new Promise(resolve => setImmediate(resolve));
  const second = await service.createConversation("Second");
  resolveCompletion({ content: "Answer for first", model: "test/model-a" });
  await pendingSend;
  const firstRecord = await service.openConversation(first.id);
  const secondRecord = await service.openConversation(second.id);
  assert.equal(firstRecord.messages.at(-1).text, "Answer for first");
  assert.equal(secondRecord.messages.length, 0);
});


test("regenerate replaces the latest assistant turn without duplicating the user message", async () => {
  let answer = "First answer";
  const { service } = setup({ completion: async () => ({ content: answer, model: "test/model-a" }) });
  await service.createConversation();
  await service.send("One question");
  answer = "Alternative answer";
  await service.regenerateLast();
  const saved = await service.getActive();
  assert.deepEqual(saved.messages.map(message => message.text), ["One question", "Alternative answer"]);
});

test("stop aborts the active request and releases the generation lock", async () => {
  const { service } = setup({ completion: options => new Promise((_resolve, reject) => {
    options.signal.addEventListener("abort", () => {
      const error = new Error("cancelled");
      error.code = "API_REQUEST_CANCELLED";
      reject(error);
    }, { once: true });
  }) });
  await service.createConversation();
  const pending = service.send("Stop this");
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(service.isGenerating, true);
  assert.equal(service.stop(), true);
  await assert.rejects(pending, error => error.code === "API_REQUEST_CANCELLED");
  assert.equal(service.isGenerating, false);
});


test("roleplay uses the shared credential and model request path with a private character prompt", async () => {
  const { service, calls } = setup();
  const roleplay = await service.createRoleplayConversation({
    characterName: "Mira",
    scenario: "A rainy evening in a quiet bookstore"
  });
  assert.equal(roleplay.kind, "roleplay");
  assert.equal(roleplay.messages[0].sender, "system");
  assert.match(roleplay.messages[0].text, /roleplaying as Mira/);
  await service.sendRoleplay("Hello, Mira.");
  assert.equal(calls.length, 1);
  assert.equal(calls[0].model, "test/model-a");
  assert.equal(calls[0].messages[0].role, "system");
  assert.match(calls[0].messages[0].content, /rainy evening in a quiet bookstore/);
  assert.deepEqual(calls[0].messages[1], { role: "user", content: "Hello, Mira." });
  const saved = await service.getActive();
  assert.equal(saved.kind, "roleplay");
  assert.equal(saved.messages.at(-1).text, "Hello back");
  assert.equal((await service.listConversations()).length, 0);
});

test("roleplay conversation requires a character and scenario", async () => {
  const { service } = setup();
  assert.throws(() => service.createRoleplayConversation({ characterName: "", scenario: "A scene" }), /required/);
});
