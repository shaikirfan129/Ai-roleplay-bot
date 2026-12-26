import { loadConfig } from "./config.js";
import { reportError } from "./errors.js";
import { createModuleRegistry } from "./module-registry.js";
import { createRouter } from "./router.js";
import { createStorageModule } from "../storage/storage-module.js";
import { createApiModule } from "../api/api-module.js";
import { createAccountModule } from "../account/account-module.js";
import { createModelModule } from "../models/model-module.js";
import { createProviderModule } from "../providers/provider-module.js";
import { createConversationModule } from "../conversations/conversation-module.js";
import { createUiModule } from "../ui/ui-module.js";

let appInstance = null;

export function createApp({ config: configOverrides = {}, storage: storageOptions = {}, api: apiOptions = {} } = {}) {
  const config = loadConfig(configOverrides);
  const modules = createModuleRegistry();
  const router = createRouter({ defaultRoute: config.defaultRoute, basePath: config.basePath });
  let storageService = null;
  let apiClient = null;
  let accountActivation = null;
  let modelManager = null;
  let providerManager = null;
  let conversationService = null;

  modules.register(createStorageModule(storageOptions));
  modules.register(createApiModule(apiOptions));
  modules.register(createAccountModule());
  modules.register(createModelModule());
  modules.register(createProviderModule());
  modules.register(createConversationModule());
  modules.register(createUiModule());
  let started = false;

  const app = {
    config,
    modules,
    router,
    get storage() { return storageService; },
    get apiClient() { return apiClient; },
    get accountActivation() { return accountActivation; },
    get modelManager() { return modelManager; },
    get providerManager() { return providerManager; },
    get conversationService() { return conversationService; },
    setAccountActivation(service) { accountActivation = service; },
    setModelManager(service) { modelManager = service; },
    setProviderManager(service) { providerManager = service; },
    setConversationService(service) { conversationService = service; },
    setApiClient(client) { apiClient = client; },
    setStorage(service) { storageService = service; },
    get started() { return started; },
    async start() {
      if (started) return this;
      await modules.initializeAll({ config, router, app: this });
      router.start();
      started = true;
      return this;
    }
  };

  return Object.freeze(app);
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
