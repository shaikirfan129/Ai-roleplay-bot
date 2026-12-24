import test from "node:test";
import assert from "node:assert/strict";
import { createRouter } from "../src/core/router.js";

test("normalizes paths and resolves registered routes", () => {
  const router = createRouter();
  const handler = () => {};
  router.register("/characters/", handler);

  assert.equal(router.resolve("/characters/"), handler);
  assert.equal(router.resolve("/missing"), null);
});

test("rejects duplicate routes and non-function handlers", () => {
  const router = createRouter();
  router.register("/chat", () => {});
  assert.throws(() => router.register("/chat", () => {}), /already registered/);
  assert.throws(() => router.register("/bad", "handler"), /must be a function/);
});

test("navigate updates the current route in non-browser environments", () => {
  const router = createRouter();
  const route = router.navigate("/roleplay");

  assert.equal(route.path, "/roleplay");
  assert.equal(router.current.path, "/roleplay");
});