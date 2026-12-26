import test from "node:test";
import assert from "node:assert/strict";
import { indexedDB } from "fake-indexeddb";
import {
  validateCharacter,
  validateConversation,
  validateSettingKey,
  STORAGE_SCHEMA_VERSION
} from "../src/storage/record-validation.js";
import { createLocalStorage } from "../src/storage/indexed-db.js";
import { createStorageModule } from "../src/storage/storage-module.js";

let databaseSequence = 0;
function createTestStorage() {
  databaseSequence += 1;
  return createLocalStorage({
    indexedDBRef: indexedDB,
    databaseName: `roleforge-test-${databaseSequence}`
  });
}

test("character records require an id and name and receive a schema version", () => {
  assert.throws(() => validateCharacter({ id: "c1" }), /name/);
  const record = validateCharacter({ id: "c1", name: "  Leela  " });
  assert.equal(record.name, "Leela");
  assert.equal(record.schemaVersion, STORAGE_SCHEMA_VERSION);
});

test("conversation records validate message shape", () => {
  assert.throws(() => validateConversation({ id: "chat-1", messages: "no" }), /array/);
  assert.throws(() => validateConversation({
    id: "chat-1",
    messages: [{ sender: "robot", text: "hello" }]
  }), /valid sender/);
  const record = validateConversation({
    id: "chat-1",
    messages: [{ sender: "user", text: "Hello" }]
  });
  assert.equal(record.messages.length, 1);
  assert.equal(record.messages[0].sender, "user");
  assert.equal(record.schemaVersion, STORAGE_SCHEMA_VERSION);
  const attributed = validateConversation({ id: "chat-2", messages: [{ sender: "assistant", text: "Hi", id: "m1", modelId: "test/model", createdAt: "2026-01-01T00:00:00.000Z", interrupted: true }] });
  assert.equal(attributed.messages[0].modelId, "test/model");
  assert.equal(attributed.messages[0].interrupted, true);
});

test("setting keys must be non-empty strings", () => {
  assert.equal(validateSettingKey(" theme "), "theme");
  assert.throws(() => validateSettingKey("  "), /non-empty/);
});

test("storage reports unavailable IndexedDB instead of silently losing data", async () => {
  const storage = createLocalStorage({ indexedDBRef: null });
  await assert.rejects(storage.initialize(), /IndexedDB is unavailable/);
});

test("storage module exposes its initialized storage service to the app", async () => {
  const module = createStorageModule({ indexedDBRef: null });
  const app = {};
  await assert.rejects(module.init({ app }), /IndexedDB is unavailable/);
  assert.equal(app.storage, undefined);
});

test("initialization creates all stores and records the schema version", async () => {
  const storage = createTestStorage();
  const db = await storage.initialize();
  assert.deepEqual([...db.objectStoreNames].sort(), [
    "assets", "characters", "conversations", "credentials", "meta", "settings"
  ]);
  assert.equal(await storage.getSetting("missing"), undefined);
  storage.close && await storage.close();
});

test("character create, read, update, list and delete work", async () => {
  const storage = createTestStorage();
  await storage.initialize();

  const created = await storage.saveCharacter({ id: "c1", name: " Leela ", visual: "red jacket" });
  assert.equal(created.name, "Leela");
  assert.equal((await storage.getCharacter("c1")).visual, "red jacket");

  const updated = await storage.saveCharacter({ id: "c1", name: "Leela Mira", visual: "blue jacket" });
  assert.equal(updated.name, "Leela Mira");
  assert.equal(updated.createdAt, created.createdAt);
  assert.equal((await storage.listCharacters()).length, 1);

  await storage.deleteCharacter("c1");
  assert.equal(await storage.getCharacter("c1"), undefined);
  assert.equal((await storage.listCharacters()).length, 0);
  await storage.close();
});

test("conversation create, read, update, list and delete work", async () => {
  const storage = createTestStorage();
  await storage.initialize();

  const created = await storage.saveConversation({
    id: "chat-1",
    messages: [{ sender: "user", text: "Hello" }]
  });
  assert.equal((await storage.getConversation("chat-1")).messages[0].text, "Hello");

  const updated = await storage.saveConversation({
    id: "chat-1",
    messages: [
      { sender: "user", text: "Hello" },
      { sender: "assistant", text: "Hi" }
    ]
  });
  assert.equal(updated.createdAt, created.createdAt);
  assert.equal((await storage.listConversations()).length, 1);
  assert.equal((await storage.getConversation("chat-1")).messages.length, 2);
  await storage.saveConversation({ id: "chat-1", messages: [{ sender: "assistant", text: "Streamed", id: "m2", modelId: "test/model", interrupted: true }] });
  const attributed = await storage.getConversation("chat-1");
  assert.equal(attributed.messages[0].modelId, "test/model");
  assert.equal(attributed.messages[0].interrupted, true);

  await storage.deleteConversation("chat-1");
  assert.equal(await storage.getConversation("chat-1"), undefined);
  await storage.close();
});

test("settings create, update, list, delete and persist after reopening", async () => {
  const name = `roleforge-settings-${++databaseSequence}`;
  let storage = createLocalStorage({ indexedDBRef: indexedDB, databaseName: name });
  await storage.initialize();
  await storage.setSetting("theme", "dark");
  await storage.setSetting("fontScale", 1.2);
  await storage.setSetting("theme", "light");
  assert.equal(await storage.getSetting("theme"), "light");
  assert.equal((await storage.listSettings()).length, 2);
  await storage.close();

  storage = createLocalStorage({ indexedDBRef: indexedDB, databaseName: name });
  await storage.initialize();
  assert.equal(await storage.getSetting("theme"), "light");
  assert.equal(await storage.getSetting("fontScale"), 1.2);
  await storage.deleteSetting("theme");
  assert.equal(await storage.getSetting("theme"), undefined);
  await storage.close();
});

test("asset Blob bytes and metadata round-trip and can be deleted", async () => {
  const storage = createTestStorage();
  await storage.initialize();
  const bytes = new Uint8Array([0, 1, 2, 127, 128, 254, 255]);
  const blob = new Blob([bytes], { type: "image/png" });

  const saved = await storage.saveAsset({
    id: "asset-1",
    blob,
    name: "portrait.png",
    relatedType: "character",
    relatedId: "c1"
  });
  assert.equal(saved.size, bytes.length);
  assert.equal(saved.mimeType, "image/png");

  const loaded = await storage.getAsset("asset-1");
  assert.equal(loaded.name, "portrait.png");
  assert.equal(loaded.relatedType, "character");
  assert.equal(loaded.relatedId, "c1");
  assert.equal(loaded.blob.type, "image/png");
  assert.deepEqual([...new Uint8Array(await loaded.blob.arrayBuffer())], [...bytes]);
  assert.equal((await storage.listAssets()).length, 1);

  await storage.deleteAsset("asset-1");
  assert.equal(await storage.getAsset("asset-1"), undefined);
  await storage.close();
});

test("invalid records and invalid asset payloads are rejected", async () => {
  const storage = createTestStorage();
  await storage.initialize();
  await assert.rejects(storage.saveCharacter({ id: "bad" }), /name/);
  await assert.rejects(storage.saveConversation({
    id: "bad-chat",
    messages: [{ sender: "other", text: "bad" }]
  }), /valid sender/);
  await assert.rejects(storage.saveAsset({ id: "bad-asset", blob: "not a blob" }), /Blob or File/);
  await storage.close();
});
