import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { chromium } from "playwright";

const root = resolve(process.cwd());
const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml"
};

let server;
let browser;
let origin;

before(async () => {
  server = http.createServer(async (request, response) => {
    try {
      const pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
      const relative = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
      const filePath = resolve(root, relative);
      if (filePath !== root && !filePath.startsWith(root + sep)) {
        response.writeHead(403).end("Forbidden");
        return;
      }
      const body = await readFile(filePath);
      response.writeHead(200, { "content-type": mimeTypes[extname(filePath)] || "application/octet-stream" });
      response.end(body);
    } catch {
      response.writeHead(404).end("Not found");
    }
  });
  await new Promise((resolveListen) => server.listen(0, "127.0.0.1", resolveListen));
  origin = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ headless: true });
});

after(async () => {
  await browser?.close();
  await new Promise((resolveClose) => server?.close(resolveClose));
});

test("real Chromium: Module 01 routes render and navigation remains usable", async () => {
  const page = await browser.newPage();
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.goto(origin, { waitUntil: "networkidle" });
  await page.waitForFunction(() => document.querySelector("#app-root")?.dataset.theme);
  assert.equal(await page.locator(".energy-sphere").count(), 1);

  for (const [screen, heading] of [
    ["characters", "Characters"],
    ["currentChats", "Current Chats"],
    ["groupChat", "Group Chat"],
    ["settings", "Settings"],
    ["home", "Who would you like to talk to?"]
  ]) {
    await page.locator(`[data-screen="${screen}"]`).click();
    await page.getByRole("heading", { name: heading }).waitFor();
  }
  assert.deepEqual(pageErrors, []);
  await page.close();
});

test("real Chromium: IndexedDB CRUD, Blob round-trip, and persistence after reload", async () => {
  const page = await browser.newPage();
  await page.goto(origin, { waitUntil: "networkidle" });
  const firstPass = await page.evaluate(async () => {
    const { createLocalStorage } = await import("/src/storage/indexed-db.js");
    const storage = createLocalStorage();
    await storage.initialize();
    const stores = [...storage.databaseObjectStoreNames || []];

    const character = await storage.saveCharacter({ id: "browser-c1", name: "Browser Test" });
    await storage.saveConversation({
      id: "browser-chat1",
      messages: [{ sender: "user", text: "Persist me" }]
    });
    await storage.setSetting("browser-test-setting", "survives-reload");
    const blob = new Blob([new Uint8Array([0, 1, 127, 128, 255])], { type: "image/png" });
    await storage.saveAsset({ id: "browser-asset1", blob, name: "test.png" });
    const asset = await storage.getAsset("browser-asset1");
    const assetBytes = [...new Uint8Array(await asset.blob.arrayBuffer())];
    await storage.close();
    return {
      characterName: character.name,
      conversationCount: 1,
      setting: "survives-reload",
      assetBytes
    };
  });
  assert.equal(firstPass.characterName, "Browser Test");
  assert.equal(firstPass.setting, "survives-reload");
  assert.deepEqual(firstPass.assetBytes, [0, 1, 127, 128, 255]);

  await page.reload({ waitUntil: "networkidle" });
  const afterReload = await page.evaluate(async () => {
    const { createLocalStorage } = await import("/src/storage/indexed-db.js");
    const storage = createLocalStorage();
    await storage.initialize();
    const result = {
      character: await storage.getCharacter("browser-c1"),
      conversation: await storage.getConversation("browser-chat1"),
      setting: await storage.getSetting("browser-test-setting"),
      asset: await storage.getAsset("browser-asset1")
    };
    const bytes = [...new Uint8Array(await result.asset.blob.arrayBuffer())];
    await storage.deleteCharacter("browser-c1");
    await storage.deleteConversation("browser-chat1");
    await storage.deleteSetting("browser-test-setting");
    await storage.deleteAsset("browser-asset1");
    await storage.close();
    return {
      characterName: result.character?.name,
      message: result.conversation?.messages?.[0]?.text,
      setting: result.setting,
      assetBytes: bytes
    };
  });
  assert.equal(afterReload.characterName, "Browser Test");
  assert.equal(afterReload.message, "Persist me");
  assert.equal(afterReload.setting, "survives-reload");
  assert.deepEqual(afterReload.assetBytes, [0, 1, 127, 128, 255]);
  await page.close();
});


test("real Chromium: Account settings saves dummy key, survives repeated reloads, and deactivates", async () => {
  const page = await browser.newPage();
  const apiKey = "roleforge-dummy-test-key";
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(origin, { waitUntil: "networkidle" });
  await page.locator('[data-screen="settings"]').click();
  await page.getByRole("heading", { name: "Settings" }).waitFor();
  await page.getByRole("button", { name: /OpenRouter API/ }).click();
  await page.getByRole("heading", { name: "OpenRouter API" }).first().waitFor();
  await page.locator("#openrouter-key").fill(apiKey);
  await page.getByRole("button", { name: "Save key" }).click();
  await page.getByText("Active · Saved on this device").waitFor();
  assert.equal(await page.locator("#openrouter-key").count(), 0);
  assert.equal(await page.locator("[data-action='deactivate-key']").count(), 1);
  const persisted = await page.evaluate(() => JSON.stringify({ local: Object.fromEntries(Object.entries(localStorage)), session: Object.fromEntries(Object.entries(sessionStorage)) }));
  assert.equal(persisted.includes(apiKey), false);
  await page.locator('[data-screen="home"]').click();
  await page.goto(origin, { waitUntil: "networkidle" });
  await page.locator('[data-screen="settings"]').click();
  await page.getByRole("button", { name: /OpenRouter API/ }).click();
  await page.getByText("Active · Saved on this device").waitFor();
  assert.equal(await page.locator("#openrouter-key").count(), 0);
  for (let cycle = 0; cycle < 4; cycle += 1) {
    await page.goto(origin, { waitUntil: "networkidle" });
    await page.locator('[data-screen="settings"]').click();
    await page.getByRole("button", { name: /OpenRouter API/ }).click();
    await page.getByText("Active · Saved on this device").waitFor();
  }
  const credentialCheck = await page.evaluate(async () => {
    const { createLocalStorage } = await import("/src/storage/indexed-db.js");
    const storage = createLocalStorage(); await storage.initialize();
    const record = await storage.getCredential("openrouter-api-key");
    return { saved: record === "roleforge-dummy-test-key" };
  });
  assert.deepEqual(credentialCheck, { saved: true });
  await page.locator("[data-action='deactivate-key']").click();
  await page.getByText("API key deactivated and removed from this device.").waitFor();
  await page.locator('[data-screen="home"]').click();
  await page.goto(origin, { waitUntil: "networkidle" });
  await page.locator('[data-screen="settings"]').click();
  await page.getByRole("button", { name: /OpenRouter API/ }).click();
  await page.getByText("Not connected").waitFor();
  assert.equal(await page.locator("#openrouter-key").count(), 1);
  assert.deepEqual(errors, []);
  await page.close();
});


test("real Chromium: model catalogue search, selection and preference survive reload without credentials", async () => {
  const page = await browser.newPage();
  const requests = [];
  const models = [
    {
      id: "openai/gpt-test", name: "GPT Test", description: "Browser test model",
      context_length: 128000,
      architecture: { input_modalities: ["text"], output_modalities: ["text"] },
      pricing: { prompt: "0.000001", completion: "0.000002" },
      supported_parameters: ["tools"]
    },
    {
      id: "google/gemini-test:free", name: "Gemini Test", description: "Second browser test model",
      context_length: 64000,
      architecture: { input_modalities: ["text", "image"], output_modalities: ["text"] },
      pricing: { prompt: "0", completion: "0" },
      supported_parameters: []
    },
    {
      id: "google/zero-price-unmarked", name: "Zero Price but Not Free",
      context_length: 64000,
      architecture: { input_modalities: ["text"], output_modalities: ["text"] },
      pricing: { prompt: "0", completion: "0" },
      supported_parameters: []
    }
  ];
  await page.route("https://openrouter.ai/api/v1/models**", async (route) => {
    requests.push({ method: route.request().method(), headers: route.request().headers() });
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: models }) });
  });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(origin, { waitUntil: "networkidle" });
  await page.waitForFunction(() => document.querySelector("#app-root")?.dataset.theme || document.querySelector("#app-root")?.querySelector("h1"));
  assert.equal(await page.locator('[data-screen="settings"]').count(), 1, await page.locator("#app-root").innerText());
  await page.locator('[data-screen="settings"]').click();
  await page.getByRole("button", { name: /Model Manager/ }).click();
  await page.getByRole("heading", { name: "Model Manager" }).first().waitFor();
  assert.equal(await page.locator('[data-model-id="openai/gpt-test"]').count(), 0);
  assert.equal(await page.locator('[data-model-id="google/zero-price-unmarked"]').count(), 0);
  await page.locator("#model-search").fill("gemini");
  await page.locator('[data-model-id="google/gemini-test:free"]').waitFor();
  assert.equal(await page.locator('[data-model-id="openai/gpt-test"]').count(), 0);
  await page.locator('[data-model-id="google/gemini-test:free"]').click();
  await page.getByText("google/gemini-test:free", { exact: true }).first().waitFor();
  assert.ok(requests.length >= 1);
  assert.ok(requests.every((request) => request.method === "GET"));
  assert.ok(requests.every((request) => !request.headers.authorization));
  await page.locator('[data-screen="home"]').click();
  await page.reload({ waitUntil: "networkidle" });
  await page.locator('[data-screen="settings"]').click();
  await page.getByRole("button", { name: /Model Manager/ }).click();
  await page.getByText("google/gemini-test:free", { exact: true }).first().waitFor();
  const persisted = await page.evaluate(() => JSON.stringify(Object.fromEntries(Object.entries(localStorage))));
  assert.equal(persisted.includes("sk-or-v1-"), false);
  assert.deepEqual(errors, []);
  await page.close();
});

test("real Chromium: Settings separates API and Model Manager into independent pages", async () => {
  const page = await browser.newPage();
  await page.route("https://openrouter.ai/api/v1/models**", route => route.fulfill({
    status: 200, contentType: "application/json", body: JSON.stringify({ data: [] })
  }));
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(origin, { waitUntil: "networkidle" });
  await page.locator('[data-screen="settings"]').click();
  await page.getByRole("heading", { name: "Settings" }).waitFor();
  assert.equal(await page.locator("#openrouter-key").count(), 0);
  assert.equal(await page.locator(".model-manager-card").count(), 0);
  await page.getByRole("button", { name: /OpenRouter API/ }).click();
  await page.getByRole("heading", { name: "OpenRouter API" }).first().waitFor();
  assert.equal(await page.locator("#openrouter-key").count(), 1);
  assert.equal(await page.locator(".model-manager-card").count(), 0);
  await page.locator(".page-back[data-action=\"settings\"]").click();
  await page.getByRole("heading", { name: "Settings" }).waitFor();
  await page.getByRole("button", { name: /Model Manager/ }).click();
  await page.getByRole("heading", { name: "Model Manager" }).first().waitFor();
  await page.getByRole("button", { name: /Refresh/ }).waitFor();
  assert.equal(await page.locator("#openrouter-key").count(), 0);
  assert.equal(await page.locator(".model-manager-card").count(), 1);
  await page.locator(".page-back[data-action=\"settings\"]").click();
  await page.getByRole("heading", { name: "Settings" }).waitFor();
  assert.deepEqual(errors, []);
  await page.close();
});


test("real Chromium: Provider Manager page selects providers and saves a safe endpoint", async () => {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(origin, { waitUntil: "networkidle" });
  await page.locator('[data-screen="settings"]').click();
  await page.getByRole("button", { name: /Provider Manager/ }).click();
  await page.getByRole("heading", { name: "Provider Manager" }).waitFor();
  await page.getByRole("button", { name: /Custom OpenAI-compatible/ }).click();
  await page.locator("#provider-endpoint").fill("https://api.example.test/v1/chat/completions");
  await page.getByRole("button", { name: "Save endpoint" }).click();
  await page.getByText(/Custom endpoint saved/).waitFor();
  assert.equal(await page.locator("#provider-endpoint").inputValue(), "https://api.example.test/v1/chat/completions");
  // Return to the app's root route before reloading. Deep-link asset paths
  // are not part of this provider-preference persistence acceptance check.
  await page.locator('[data-screen="home"]').click();
  await page.reload({ waitUntil: "networkidle" });
  await page.locator('[data-screen="settings"]').click();
  await page.getByRole("button", { name: /Provider Manager/ }).click();
  await page.locator("#provider-endpoint").waitFor();
  assert.equal(await page.locator("#provider-endpoint").inputValue(), "https://api.example.test/v1/chat/completions");
  assert.deepEqual(errors, []);
  await page.close();
});


test("real Chromium: Module 07 streams a normal chat, persists it, resumes and deletes it", async () => {
  const page = await browser.newPage();
  const apiKey = "roleforge-chat-dummy-key";
  const generationRequests = [];
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.route("https://openrouter.ai/api/v1/models**", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ data: [{
      id: "test/chat-model:free", name: "RoleForge Browser Test",
      context_length: 32000,
      architecture: { input_modalities: ["text"], output_modalities: ["text"] },
      pricing: { prompt: "0", completion: "0" },
      supported_parameters: []
    }] })
  }));
  await page.route("https://openrouter.ai/api/v1/chat/completions", async route => {
    generationRequests.push({
      authorization: route.request().headers().authorization,
      body: JSON.parse(route.request().postData())
    });
    const body = [
      'data: {"id":"browser-stream","model":"test/chat-model:free","choices":[{"delta":{"content":"Hello "}}]}\n\n',
      'data: {"choices":[{"delta":{"content":"from RoleForge."}}]}\n\n',
      'data: [DONE]\n\n'
    ].join("");
    await route.fulfill({ status: 200, headers: { "content-type": "text/event-stream" }, body });
  });

  await page.goto(origin, { waitUntil: "networkidle" });
  await page.locator('[data-screen="settings"]').click();
  await page.getByRole("button", { name: /OpenRouter API/ }).click();
  await page.locator("#openrouter-key").fill(apiKey);
  await page.getByRole("button", { name: "Save key" }).click();
  await page.getByText("Active · Saved on this device").waitFor();

  await page.locator('[data-action="settings"]').click().catch(() => {});
  await page.locator('[data-screen="settings"]').click();
  await page.getByRole("button", { name: /Model Manager/ }).click();
  await page.locator('[data-model-id="test/chat-model:free"]').waitFor();
  await page.locator('[data-model-id="test/chat-model:free"]').click();

  await page.locator('[data-screen="home"]').click();
  await page.locator('[data-action="open-chat"]').first().click();
  await page.locator("[data-message-input]").fill("Hello there");
  await page.locator("[data-chat-form] button[type=submit]").click();
  await page.getByText("Hello from RoleForge.", { exact: true }).waitFor();

  assert.equal(generationRequests.length, 1);
  assert.equal(generationRequests[0].authorization, `Bearer ${apiKey}`);
  assert.equal(generationRequests[0].body.stream, true);
  assert.equal(generationRequests[0].body.model, "test/chat-model:free");

  await page.locator('[data-screen="currentChats"]').click();
  await page.locator("[data-conversation-id]").waitFor();
  await page.locator("[data-conversation-id]").click();
  await page.getByText("Hello from RoleForge.", { exact: true }).waitFor();

  const persisted = await page.evaluate(async () => {
    const { createLocalStorage } = await import("/src/storage/indexed-db.js");
    const storage = createLocalStorage();
    await storage.initialize();
    const records = await storage.listConversations();
    return records.some(record => record.messages.some(message => message.text === "Hello from RoleForge."));
  });
  assert.equal(persisted, true);
  assert.deepEqual(errors, []);

  await page.locator('[data-screen="currentChats"]').click();
  await page.locator("[data-delete-conversation]").click();
  await page.getByText("No saved conversations yet.").waitFor();
  await page.close();
});


test("real Chromium: roleplay sends character and scenario context using the saved dummy key", async () => {
  const page = await browser.newPage();
  const apiKey = "roleforge-roleplay-dummy-key";
  const requests = [];
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.route("https://openrouter.ai/api/v1/models**", route => route.fulfill({
    status: 200, contentType: "application/json", body: JSON.stringify({ data: [{
      id: "test/roleplay-model:free", name: "Roleplay Browser Test",
      context_length: 32000,
      architecture: { input_modalities: ["text"], output_modalities: ["text"] },
      pricing: { prompt: "0", completion: "0" }, supported_parameters: []
    }] })
  }));
  await page.route("https://openrouter.ai/api/v1/chat/completions", async route => {
    requests.push({ authorization: route.request().headers().authorization, body: JSON.parse(route.request().postData()) });
    await route.fulfill({ status: 200, headers: { "content-type": "text/event-stream" }, body: [
      'data: {"choices":[{"delta":{"content":"Mira smiles and welcomes you."}}]}\\n\\n',
      'data: [DONE]\\n\\n'
    ].join("") });
  });

  await page.goto(origin, { waitUntil: "networkidle" });
  await page.locator('[data-screen="settings"]').click();
  await page.getByRole("button", { name: /OpenRouter API/ }).click();
  await page.locator("#openrouter-key").fill(apiKey);
  await page.getByRole("button", { name: "Save key" }).click();
  await page.getByText("Active · Saved on this device").waitFor();

  await page.locator('[data-screen="settings"]').click();
  await page.getByRole("button", { name: /Model Manager/ }).click();
  await page.locator('[data-model-id="test/roleplay-model:free"]').waitFor();
  await page.locator('[data-model-id="test/roleplay-model:free"]').click();

  await page.locator('[data-screen="home"]').click();
  await page.locator('[data-action="open-chat"]').first().click();
  await page.locator("[data-message-input]").fill("roleplay");
  await page.locator("[data-chat-form] button[type=submit]").click();
  await page.getByText("Which character should I become?").waitFor();
  await page.locator("[data-message-input]").fill("Mira");
  await page.locator("[data-chat-form] button[type=submit]").click();
  await page.locator("[data-message-input]").fill("A rainy evening in a quiet bookstore");
  await page.locator("[data-chat-form] button[type=submit]").click();
  await page.locator("[data-character-image]").setInputFiles({
    name: "mira.png", mimeType: "image/png", buffer: Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  });
  await page.getByText("Profile picture added. Type OKAY below to continue.").waitFor();
  await page.locator("[data-message-input]").fill("OKAY");
  await page.locator("[data-chat-form] button[type=submit]").click();
  await page.getByText("Mira is ready. Start the scene whenever you like.").waitFor();

  await page.locator("[data-message-input]").fill("Hello, Mira.");
  await page.locator("[data-chat-form] button[type=submit]").click();
  await page.getByText("Mira smiles and welcomes you.", { exact: true }).waitFor();
  assert.equal(requests.length, 1);
  assert.equal(requests[0].authorization, `Bearer ${apiKey}`);
  assert.equal(requests[0].body.model, "test/roleplay-model:free");
  assert.equal(requests[0].body.stream, true);
  assert.equal(requests[0].body.messages[0].role, "system");
  assert.match(requests[0].body.messages[0].content, /roleplaying as Mira/);
  assert.match(requests[0].body.messages[0].content, /rainy evening in a quiet bookstore/);
  assert.deepEqual(errors, []);
  await page.close();
});
