import { createLocalStorage } from "./indexed-db.js";

export function createStorageModule(options = {}) {
  let storage;

  return {
    id: "storage-system",
    version: "0.1.0",
    async init({ app }) {
      storage = createLocalStorage(options);
      await storage.initialize();
      app.setStorage(storage);
    },
    get storage() {
      return storage || null;
    }
  };
}
