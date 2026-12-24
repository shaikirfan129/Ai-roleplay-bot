import test from "node:test";
import assert from "node:assert/strict";
import { createRouter } from "../src/core/router.js";
import { createUiModule } from "../src/ui/ui-module.js";

class FakeElement {
  constructor(dataset = {}, parentElement = null) {
    this.dataset = dataset;
    this.parentElement = parentElement;
  }

  closest(selector) {
    const key = selector === "[data-action]"
      ? "action"
      : selector === "[data-route]"
        ? "route"
        : selector === "[data-character]"
          ? "character"
          : null;

    let element = this;
    while (element) {
      if (key && Object.hasOwn(element.dataset, key)) return element;
      element = element.parentElement;
    }
    return null;
  }
}

function setupUi() {
  const listeners = {};
  const root = {
    innerHTML: "",
    addEventListener(name, callback) {
      listeners[name] = callback;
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
  return { root, router, listeners };
}

test("UI module connects routes and renders the requested page", () => {
  const { root, router } = setupUi();

  router.navigate("/");
  assert.match(root.innerHTML, /Welcome back/);

  router.navigate("/characters");
  assert.match(root.innerHTML, /Browse the demo character catalogue/);

  router.navigate("/profile");
  assert.match(root.innerHTML, /Maya Rathod/);

  delete globalThis.document;
  delete globalThis.Element;
});

test("roleplay action keeps the chosen character and drawer links navigate", () => {
  const { root, router, listeners } = setupUi();

  const roleplayButton = new FakeElement({ action: "start-roleplay", character: "ravi" });
  const roleplayChild = new FakeElement({}, roleplayButton);
  listeners.click({ target: roleplayChild });

  assert.equal(router.current.path, "/sessions");
  assert.match(root.innerHTML, /Selected character:.*Ravi/);

  const backdrop = new FakeElement({ action: "close-drawer" });
  const drawer = new FakeElement({}, backdrop);
  const navButton = new FakeElement({ route: "characters" }, drawer);
  listeners.click({ target: navButton });

  assert.equal(router.current.path, "/characters");
  assert.match(root.innerHTML, /Browse the demo character catalogue/);

  delete globalThis.document;
  delete globalThis.Element;
});
