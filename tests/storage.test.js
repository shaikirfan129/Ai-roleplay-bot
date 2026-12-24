import test from "node:test";
import assert from "node:assert/strict";
import {
  validateCharacter,
  validateConversation,
  validateSettingKey,
  STORAGE_SCHEMA_VERSION
} from "../src/storage/record-validation.js";
import { createLocalStorage } from "../src/storage/indexed-db.js";
import { createStorageModule } from "../src/storage/storage-module.js";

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
  assert.equal(record.schemaVersion, STORAGE_SCHEMA_VERSION);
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
