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

test("supports GitHub Pages project-site paths", () => {
  const router = createRouter({ basePath: "/Ai-roleplay-bot" });
  const home = () => {};
  const characters = () => {};
  router.register("/", home);
  router.register("/characters", characters);

  assert.equal(router.resolve("/Ai-roleplay-bot/"), home);
  assert.equal(router.resolve("/Ai-roleplay-bot"), home);
  assert.equal(router.resolve("/Ai-roleplay-bot/characters/"), characters);
});

test("falls back to the home route for unknown paths", () => {
  const router = createRouter();
  const home = () => {};
  router.register("/", home);

  const result = router.navigate("/does-not-exist");
  assert.equal(result.path, "/");
  assert.equal(result.handler, home);
});

test("rejects duplicate routes and non-function handlers", () => {
  const router = createRouter();
  router.register("/chat", () => {});

  assert.throws(() => router.register("/chat", () => {}), /already registered/);
  assert.throws(() => router.register("/bad", "handler"), /must be a function/);
});

test("navigate updates the current route in non-browser environments", () => {
  const router = createRouter();
  router.register("/roleplay", () => {});
  const route = router.navigate("/roleplay");

  assert.equal(route.path, "/roleplay");
  assert.equal(router.current.path, "/roleplay");
});
