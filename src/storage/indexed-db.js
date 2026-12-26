import {
  validateCharacter,
  validateConversation,
  validateSettingKey,
  STORAGE_SCHEMA_VERSION
} from "./record-validation.js";

export const DATABASE_NAME = "roleforge-local";
export const DATABASE_VERSION = 2;

const STORES = Object.freeze({
  characters: "characters",
  conversations: "conversations",
  assets: "assets",
  settings: "settings",
  meta: "meta",\n  credentials: "credentials"
});

function requestValue(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("IndexedDB request failed."));
  });
}

function transactionDone(transaction) {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error || new Error("IndexedDB transaction aborted."));
    transaction.onerror = () => reject(transaction.error || new Error("IndexedDB transaction failed."));
  });
}

export function openRoleForgeDatabase(indexedDBRef = globalThis.indexedDB) {
  if (!indexedDBRef || typeof indexedDBRef.open !== "function") {
    return Promise.reject(new Error("IndexedDB is unavailable in this browser."));
  }

  return new Promise((resolve, reject) => {
    const request = indexedDBRef.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      for (const storeName of Object.values(STORES)) {
        if (!db.objectStoreNames.contains(storeName)) {
          const options = storeName === "settings" || storeName === "meta" || storeName === "credentials" || storeName === "credentials"
            ? { keyPath: "key" }
            : { keyPath: "id" };
          const store = db.createObjectStore(storeName, options);
          if (storeName === "characters" || storeName === "conversations") {
            store.createIndex("updatedAt", "updatedAt", { unique: false });
          }
        }
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Could not open RoleForge storage."));
    request.onblocked = () => reject(new Error("RoleForge storage upgrade is blocked by another open tab."));
  });
}

export function createLocalStorage({ indexedDBRef, databaseName = DATABASE_NAME } = {}) {
  let databasePromise;

  function database() {
    if (!databasePromise) {
      if (databaseName === DATABASE_NAME) {
        databasePromise = openRoleForgeDatabase(indexedDBRef);
      } else {
        databasePromise = openNamedDatabase(indexedDBRef, databaseName);
      }
    }
    return databasePromise;
  }

  function run(storeName, mode, operation) {
    return database().then(async (db) => {
      const transaction = db.transaction(storeName, mode);
      const done = transactionDone(transaction);
      const request = operation(transaction.objectStore(storeName));
      const [result] = await Promise.all([requestValue(request), done]);
      return result;
    });
  }

  async function put(storeName, record) {
    return run(storeName, "readwrite", (store) => store.put(record));
  }

  async function get(storeName, id) {
    return run(storeName, "readonly", (store) => store.get(id));
  }

  async function list(storeName) {
    return run(storeName, "readonly", (store) => store.getAll());
  }

  async function remove(storeName, id) {
    await run(storeName, "readwrite", (store) => store.delete(id));
  }

  return Object.freeze({
    async initialize() {
      const db = await database();
      await run(STORES.meta, "readwrite", (store) => store.put({
        key: "schemaVersion",
        value: STORAGE_SCHEMA_VERSION,
        updatedAt: new Date().toISOString()
      }));
      return db;
    },

    async saveCharacter(input) {
      const now = new Date().toISOString();
      const candidate = validateCharacter({ ...input, createdAt: input?.createdAt || now, updatedAt: now });
      const existing = await get(STORES.characters, candidate.id);
      const record = validateCharacter({
        ...candidate,
        createdAt: input?.createdAt || existing?.createdAt || now,
        updatedAt: now
      });
      await put(STORES.characters, record);
      return record;
    },
    getCharacter: (id) => get(STORES.characters, id),
    listCharacters: () => list(STORES.characters),
    deleteCharacter: (id) => remove(STORES.characters, id),

    async saveConversation(input) {
      const now = new Date().toISOString();
      const candidate = validateConversation({ ...input, createdAt: input?.createdAt || now, updatedAt: now });
      const existing = await get(STORES.conversations, candidate.id);
      const record = validateConversation({
        ...candidate,
        createdAt: input?.createdAt || existing?.createdAt || now,
        updatedAt: now
      });
      await put(STORES.conversations, record);
      return record;
    },
    getConversation: (id) => get(STORES.conversations, id),
    listConversations: () => list(STORES.conversations),
    deleteConversation: (id) => remove(STORES.conversations, id),

    async saveAsset({ id, blob, name = "", mimeType, relatedType = "", relatedId = "" }) {
      if (typeof id !== "string" || !id.trim()) throw new TypeError("Asset requires a non-empty id.");
      if (!blob || typeof blob !== "object" || typeof blob.size !== "number") {
        throw new TypeError("Asset data must be a Blob or File.");
      }
      const record = {
        id,
        blob,
        name: String(name),
        mimeType: mimeType || blob.type || "application/octet-stream",
        size: blob.size,
        relatedType: String(relatedType),
        relatedId: String(relatedId),
        createdAt: new Date().toISOString(),
        schemaVersion: STORAGE_SCHEMA_VERSION
      };
      await put(STORES.assets, record);
      return record;
    },
    getAsset: (id) => get(STORES.assets, id),
    listAssets: () => list(STORES.assets),
    deleteAsset: (id) => remove(STORES.assets, id),

    async saveCredential(key, value) {\n      if (typeof key !== "string" || !key.trim()) throw new TypeError("Credential key is required.");\n      await put(STORES.credentials, { key, value });\n      return true;\n    },\n    async getCredential(key) {\n      const record = await get(STORES.credentials, key);\n      return record ? record.value : undefined;\n    },\n    async deleteCredential(key) {\n      await remove(STORES.credentials, key);\n    },\n\n    async setSetting(key, value) {
      const record = {
        key: validateSettingKey(key),
        value,
        updatedAt: new Date().toISOString(),
        schemaVersion: STORAGE_SCHEMA_VERSION
      };
      await put(STORES.settings, record);
      return record;
    },
    async getSetting(key) {
      const record = await get(STORES.settings, validateSettingKey(key));
      return record ? record.value : undefined;
    },
    listSettings: () => list(STORES.settings),
    deleteSetting: (key) => remove(STORES.settings, validateSettingKey(key)),

    async close() {
      if (databasePromise) (await databasePromise).close();
      databasePromise = null;
    }
  });
}

function openNamedDatabase(indexedDBRef = globalThis.indexedDB, name) {
  if (!indexedDBRef || typeof indexedDBRef.open !== "function") {
    return Promise.reject(new Error("IndexedDB is unavailable in this browser."));
  }
  return new Promise((resolve, reject) => {
    const request = indexedDBRef.open(name, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      for (const storeName of Object.values(STORES)) {
        if (!db.objectStoreNames.contains(storeName)) {
          const options = storeName === "settings" || storeName === "meta" || storeName === "credentials"
            ? { keyPath: "key" }
            : { keyPath: "id" };
          const store = db.createObjectStore(storeName, options);
          if (storeName === "characters" || storeName === "conversations") {
            store.createIndex("updatedAt", "updatedAt", { unique: false });
          }
        }
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Could not open RoleForge storage."));
    request.onblocked = () => reject(new Error("RoleForge storage upgrade is blocked by another open tab."));
  });
}
