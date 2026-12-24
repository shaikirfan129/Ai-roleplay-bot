import test from "node:test";
import assert from "node:assert/strict";
import { loadConfig } from "../src/core/config.js";

test("uses a relative service-worker path during local development", () => {
  const config = loadConfig({ basePath: "" });
  assert.equal(config.basePath, "");
  assert.equal(config.serviceWorkerPath, "./service-worker.js");
});

test("uses the project service-worker path on GitHub Pages", () => {
  const config = loadConfig({ basePath: "/Ai-roleplay-bot" });
  assert.equal(config.basePath, "/Ai-roleplay-bot");
  assert.equal(config.serviceWorkerPath, "/Ai-roleplay-bot/service-worker.js");
});

test("keeps one consistent app version", () => {
  assert.equal(loadConfig().appVersion, "0.4.0");
});
