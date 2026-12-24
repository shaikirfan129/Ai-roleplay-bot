import test from "node:test";
import assert from "node:assert/strict";
import { createModuleRegistry } from "../src/core/module-registry.js";

test("registers and initializes modules once", async () => {
  const registry = createModuleRegistry();
  let calls = 0;
  registry.register({ id: "sample", init: () => { calls += 1; } });

  await registry.initializeAll({});
  await registry.initializeAll({});

  assert.equal(calls, 1);
  assert.equal(registry.isInitialized("sample"), true);
});

test("rejects duplicate module identifiers", () => {
  const registry = createModuleRegistry();
  registry.register({ id: "sample" });
  assert.throws(() => registry.register({ id: "sample" }), /already registered/);
});

test("rejects invalid module definitions", () => {
  const registry = createModuleRegistry();
  assert.throws(() => registry.register({ id: "" }), /non-empty string id/);
  assert.throws(() => registry.register({ id: "bad", init: true }), /must be a function/);
});