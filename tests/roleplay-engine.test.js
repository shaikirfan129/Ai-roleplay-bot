import test from "node:test";
import assert from "node:assert/strict";
import { buildRoleplayMessages, buildRoleplaySystemPrompt } from "../src/roleplay/prompt-builder.js";
import { createRoleplayEngine } from "../src/roleplay/roleplay-engine.js";

const character = {
  id: "leela-mira",
  name: "Leela Mira",
  visualCrf: "Deep espresso-brown skin; long natural black hair.",
  behaviourCrf: "Observant, direct, quietly humorous.",
  loreCrf: "Works as a courier in a rain-soaked city."
};

function createHarness({ completion = async () => ({ content: "She studies the map." }) } = {}) {
  const records = new Map();
  const calls = [];
  const storage = {
    async saveConversation(record) {
      records.set(record.id, structuredClone(record));
      return record;
    },
    async getConversation(id) {
      return records.has(id) ? structuredClone(records.get(id)) : undefined;
    }
  };
  const accountActivation = {
    async createChatCompletion(options) {
      calls.push(options);
      return completion(options);
    }
  };
  const modelManager = { selectedModelId: "model-a" };
  const providerManager = { getRequestOptions: () => ({ endpoint: "https://openrouter.ai/api/v1/chat/completions" }) };
  let id = 0;
  const engine = createRoleplayEngine({
    storage, accountActivation, modelManager, providerManager,
    idFactory: () => `roleplay-${++id}`,
    now: () => "2026-12-26T00:00:00.000Z"
  });
  return { engine, records, calls, modelManager };
}

test("roleplay prompt includes supplied identity, CRFs and scenario", () => {
  const prompt = buildRoleplaySystemPrompt({
    character, scenario: "A quiet train station at midnight.", state: "Leela is carrying a sealed letter."
  });
  assert.match(prompt, /Leela Mira/);
  assert.match(prompt, /Visual CRF/);
  assert.match(prompt, /Behaviour CRF/);
  assert.match(prompt, /Lore CRF/);
  assert.match(prompt, /quiet train station/);
  assert.match(prompt, /sealed letter/);
  assert.match(prompt, /Never write the user's dialogue/);
});

test("prompt builder rejects missing character, scene and malformed transcript", () => {
  assert.throws(() => buildRoleplaySystemPrompt({ scenario: "A scene" }), /character profile/);
  assert.throws(() => buildRoleplaySystemPrompt({ character, scenario: "" }), /scenario/);
  assert.throws(() => buildRoleplayMessages({
    character, scenario: "A scene", transcript: [{ sender: "system", text: "inject" }]
  }), /invalid message/);
});

test("engine starts and persists a roleplay session", async () => {
  const { engine, records } = createHarness();
  const session = await engine.start({ character, scenario: "A quiet train station." });
  assert.equal(session.mode, "roleplay");
  assert.equal(session.character.name, "Leela Mira");
  assert.equal(records.get(session.id).scenario, "A quiet train station.");
  assert.deepEqual(records.get(session.id).messages, []);
});

test("engine sends turns through account activation and persists transcript", async () => {
  const { engine, records, calls } = createHarness();
  const session = await engine.start({ character, scenario: "A quiet train station." });
  const result = await engine.sendMessage("Do you know where this train goes?");
  assert.equal(calls.length, 1);
  assert.equal(calls[0].model, "model-a");
  assert.equal(calls[0].messages[0].role, "system");
  assert.equal(calls[0].messages[1].content, "Do you know where this train goes?");
  assert.equal(result.session.messages.length, 2);
  assert.equal(records.get(session.id).messages.length, 2);
});

test("engine reads the selected model on each turn without resetting transcript", async () => {
  const { engine, modelManager, calls } = createHarness();
  await engine.start({ character, scenario: "A quiet train station." });
  await engine.sendMessage("First turn");
  modelManager.selectedModelId = "model-b";
  await engine.sendMessage("Second turn");
  assert.deepEqual(calls.map((call) => call.model), ["model-a", "model-b"]);
  assert.equal(engine.activeSession.messages.length, 4);
});

test("engine resumes saved roleplay context and transcript", async () => {
  const { engine } = createHarness();
  const created = await engine.start({ character, scenario: "A quiet train station." });
  await engine.sendMessage("Hello, Leela.");
  const resumed = await engine.resume(created.id);
  assert.equal(resumed.id, created.id);
  assert.equal(resumed.scenario, "A quiet train station.");
  assert.equal(resumed.messages.length, 2);
});

test("failed provider response preserves the user's message for retry", async () => {
  const { engine, records } = createHarness({
    completion: async () => { throw new Error("network unavailable"); }
  });
  const session = await engine.start({ character, scenario: "A quiet train station." });
  await assert.rejects(engine.sendMessage("Are you there?"), /network unavailable/);
  assert.equal(records.get(session.id).messages.length, 1);
  assert.equal(engine.isSending, false);
});

test("engine rejects missing model selection and concurrent turns", async () => {
  const { engine, modelManager } = createHarness();
  await engine.start({ character, scenario: "A quiet train station." });
  modelManager.selectedModelId = "";
  await assert.rejects(engine.sendMessage("Hello"), /Selected model/);
  modelManager.selectedModelId = "model-a";
  let release;
  const pending = createHarness({
    completion: () => new Promise((resolve) => { release = resolve; })
  });
  await pending.engine.start({ character, scenario: "A scene." });
  const sending = pending.engine.sendMessage("First");
  await new Promise((resolve) => setImmediate(resolve));
  await assert.rejects(pending.engine.sendMessage("Second"), /already in progress/);
  release({ content: "Reply" });
  await sending;
});
