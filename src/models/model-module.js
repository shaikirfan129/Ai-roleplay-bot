import { createModelManager } from "./model-manager.js";
import { createModelCatalogClient } from "./model-catalog.js";

export function createModelModule(options = {}) {
  let manager = null;
  return {
    id: "model-manager",
    version: "0.1.0",
    async init({ app }) {
      const catalogClient = options.catalogClient || createModelCatalogClient(options.catalog);
      manager = createModelManager({ storage: app.storage, catalogClient });
      await manager.initialize();
      app.setModelManager(manager);
    },
    get manager() { return manager; }
  };
}
