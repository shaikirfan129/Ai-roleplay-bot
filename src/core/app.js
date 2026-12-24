import { loadConfig } from "./config.js";
import { reportError } from "./errors.js";
import { createModuleRegistry } from "./module-registry.js";
import { createRouter } from "./router.js";
import { createUiModule } from "../ui/ui-module.js";

let appInstance = null;

export function createApp({ config: configOverrides = {} } = {}) {
  const config = loadConfig(configOverrides);
  const modules = createModuleRegistry();
  const router = createRouter({ defaultRoute: config.defaultRoute, basePath: config.basePath });
  modules.register(createUiModule());
  let started = false;

  return Object.freeze({
    config,
    modules,
    router,
    get started() { return started; },
    async start() {
      if (started) return this;
      await modules.initializeAll({ config, router, app: this });
      router.start();
      started = true;
      return this;
    }
  });
}

export async function startApp(options = {}) {
  if (appInstance) return appInstance;

  try {
    appInstance = createApp(options);
    await appInstance.start();

    if (typeof window !== "undefined" && typeof navigator !== "undefined" &&
        "serviceWorker" in navigator && window.isSecureContext) {
      navigator.serviceWorker.register(appInstance.config.serviceWorkerPath)
        .catch((error) => reportError(error, { source: "service-worker" }));
    }

    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("roleforge:ready", {
        detail: { version: appInstance.config.appVersion }
      }));
    }
    return appInstance;
  } catch (error) {
    reportError(error, { source: "startup" });
    appInstance = null;
    throw error;
  }
}
