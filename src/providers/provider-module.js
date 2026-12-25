import { createProviderManager } from "./provider-manager.js";

export function createProviderModule(options = {}) {
  let manager = null;
  return {
    id: "provider-manager",
    version: "0.1.0",
    async init({ app }) {
      manager = createProviderManager({ storage: app.storage, ...options });
      await manager.initialize();
      app.setProviderManager(manager);
    },
    get manager() { return manager; }
  };
}
