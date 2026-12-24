import test from "node:test";
import assert from "node:assert/strict";
import { createRouter } from "../src/core/router.js";
import { createUiModule } from "../src/ui/ui-module.js";
import { renderHome } from "../src/ui/views.js";

class FakeElement {
  constructor(dataset = {}, parentElement = null) {
    this.dataset = dataset;
    this.parentElement = parentElement;
    this.files = [];
    this.value = "";
  }

  closest(selector) {
    const key = selector === "[data-action]" ? "action" : null;
    let element = this;

    while (element) {
      if (key && Object.hasOwn(element.dataset, key)) return element;
      element = element.parentElement;
    }

    return null;
  }

  matches(selector) {
    return selector === "[data-character-image]";
  }
}

function setupUi() {
  const listeners = {};
  const input = { value: "" };
  const root = {
    innerHTML: "",
    addEventListener(name, callback) {
      listeners[name] = callback;
    },
    querySelector(selector) {
      return selector === "[data-message-input]" ? input : null;
    },
    insertAdjacentHTML(position, html) {
      this.innerHTML += html;
    }
  };

  globalThis.Element = FakeElement;
  globalThis.document = {
    querySelector(selector) {
      return selector === "#app-root" ? root : null;
    }
  };

  const router = createRouter();
  createUiModule().init({ router });
  return { root, router, listeners, input };
}

function click(listeners, action) {
  listeners.click({ target: new FakeElement({ action }) });
}

function submit(listeners, input, value) {
  input.value = value;
  listeners.submit({ preventDefault() {} });
}

function cleanup() {
  delete globalThis.document;
  delete globalThis.Element;
}

test("home is a minimal sphere screen with no dashboard cards", () => {
  const html = renderHome();

  assert.match(html, /energy-sphere/);
  assert.match(html, /data-action="open-chat"/);
  assert.doesNotMatch(html, /Recent conversations|Browse library|quick-grid|character-grid/);
});

test("tapping the sphere opens a normal chat", () => {
  const { root, router, listeners } = setupUi();

  click(listeners, "open-chat");

  assert.equal(router.current.path, "/chat");
  assert.match(root.innerHTML, /New conversation/);
  assert.match(root.innerHTML, /What would you like to talk to/);

  cleanup();
});

test("roleplay setup asks for character, scenario, image and confirmation", () => {
  const { root, router, listeners, input } = setupUi();

  click(listeners, "open-chat");
  submit(listeners, input, "roleplay");
  assert.match(root.innerHTML, /Which character should I become/);

  submit(listeners, input, "Catwoman");
  assert.match(root.innerHTML, /What scenario should we play/);

  submit(listeners, input, "A rooftop meeting in Gotham");
  assert.match(root.innerHTML, /Upload character picture/);

  const imageBlob = new Blob(["image"], { type: "image/png" });
  listeners.change({ target: { matches: () => true, files: [imageBlob] } });
  assert.match(root.innerHTML, /type OKAY below to activate/);

  submit(listeners, input, "okay");
  assert.match(root.innerHTML, /Catwoman/);
  assert.match(root.innerHTML, /Character active/);
  assert.match(root.innerHTML, /Visual, Behaviour and Lore CRF sections/);

  click(listeners, "open-profile");
  assert.match(root.innerHTML, /Visual CRF/);
  assert.match(root.innerHTML, /Behaviour CRF/);
  assert.match(root.innerHTML, /Lore CRF/);
  assert.match(root.innerHTML, /Images/);

  cleanup();
});
