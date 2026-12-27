import test from "node:test";
import assert from "node:assert/strict";
import { createRouter } from "../src/core/router.js";
import { createUiModule } from "../src/ui/ui-module.js";
import { renderHome, renderNavigation } from "../src/ui/views.js";

class FakeElement {
  constructor(dataset = {}, parentElement = null) {
    this.dataset = dataset;
    this.parentElement = parentElement;
    this.files = [];
    this.value = "";
  }
  closest(selector) {
    const key = selector === "[data-action]" ? "action" : selector === "[data-screen]" ? "screen" : null;
    let element = this;
    while (element) {
      if (key && Object.hasOwn(element.dataset, key)) return element;
      element = element.parentElement;
    }
    return null;
  }
  matches(selector) { return selector === "[data-character-image]"; }
}

function setupUi() {
  const listeners = {};
  const input = { value: "" };
  const root = {
    innerHTML: "",
    dataset: {},
    addEventListener(name, callback) { listeners[name] = callback; },
    querySelector(selector) { return selector === "[data-message-input]" ? input : null; },
    insertAdjacentHTML(position, html) { this.innerHTML += html; }
  };
  globalThis.Element = FakeElement;
  globalThis.document = { querySelector: (selector) => selector === "#app-root" ? root : null };
  const router = createRouter();
  const conversationService = {
    activeConversationId: "test-chat", isGenerating: false,
    async createConversation() { return { id: "test-chat", messages: [] }; },
    async getActive() { return { id: "test-chat", messages: [] }; },
    async createRoleplayConversation({ characterName, scenario }) { return { id: "roleplay-chat", kind: "roleplay", messages: [{ sender: "system", internal: true, text: `${characterName}: ${scenario}` }] }; },
    async send() { return { conversation: { messages: [] } }; },
    async sendRoleplay() { return { conversation: { messages: [] } }; },
    stop() { return false; }
  };
  createUiModule().init({ router, app: { conversationService } });
  return { root, router, listeners, input };
}

function click(listeners, dataset) {
  listeners.click({ target: new FakeElement(dataset) });
}
function submit(listeners, input, value) {
  input.value = value;
  listeners.submit({ preventDefault() {} });
}
function cleanup() {
  delete globalThis.document;
  delete globalThis.Element;
}

test("home is minimal and opens a chat from the sphere", () => {
  const html = renderHome();
  assert.match(html, /energy-sphere/);
  assert.match(html, /data-action="open-chat"/);
  assert.doesNotMatch(html, /Recent conversations|Browse library|quick-grid|character-grid/);
});

test("bottom navigation has the five requested tabs", () => {
  const html = renderNavigation("home");
  for (const label of ["Home", "Characters", "Current Chats", "Group Chat", "Settings"]) {
    assert.match(html, new RegExp(label));
  }
  assert.equal((html.match(/class="bottom-tab/g) || []).length, 5);
});

test("sphere opens a normal chat and bottom tabs navigate", () => {
  const { root, router, listeners } = setupUi();
  click(listeners, { action: "open-chat" });
  assert.equal(router.current.path, "/chat");
  assert.match(root.innerHTML, /New conversation/);
  assert.match(root.innerHTML, /Current Chats/);

  click(listeners, { screen: "characters" });
  assert.equal(router.current.path, "/characters");
  assert.match(root.innerHTML, /Your character library/);

  click(listeners, { screen: "groupChat" });
  assert.equal(router.current.path, "/group-chat");
  assert.match(root.innerHTML, /multiple characters/);

  click(listeners, { screen: "settings" });
  assert.equal(router.current.path, "/settings");
  cleanup();
});

test("roleplay setup asks for character, scenario, image and confirmation", async () => {
  const { root, listeners, input } = setupUi();
  click(listeners, { action: "open-chat" });
  submit(listeners, input, "roleplay");
  assert.match(root.innerHTML, /Which character should I become/);
  submit(listeners, input, "Catwoman");
  assert.match(root.innerHTML, /What scenario should we play/);
  submit(listeners, input, "A rooftop meeting in Gotham");
  assert.match(root.innerHTML, /Upload character picture/);

  listeners.change({ target: { matches: () => true, files: [new Blob(["image"], { type: "image/png" })] } });
  assert.match(root.innerHTML, /Type OKAY below to continue/i);
  submit(listeners, input, "okay");
  await new Promise(resolve => setImmediate(resolve));
  assert.match(root.innerHTML, /Catwoman/);
  assert.match(root.innerHTML, /Character active/);
  click(listeners, { action: "open-profile" });
  assert.match(root.innerHTML, /Visual CRF/);
  assert.match(root.innerHTML, /Behaviour CRF/);
  assert.match(root.innerHTML, /Lore CRF/);
  assert.match(root.innerHTML, /Images/);
  cleanup();
});
