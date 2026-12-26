import { ApiRequestError } from "../api/api-errors.js";

const CREDENTIAL_ID = "openrouter-api-key";
const WRAPPING_KEY_ID = "roleforge-credential-wrapping-key";

export function createCredentialSession({ validator, apiClient, storage, cryptoRef = globalThis.crypto } = {}) {
  if (typeof validator !== "function") throw new TypeError("A credential validator is required.");
  if (!storage || typeof storage.getCredential !== "function" || typeof storage.saveCredential !== "function" || typeof storage.deleteCredential !== "function") {
    throw new TypeError("Credential session requires persistent local credential storage.");
  }
  let activeKey = null;
  let metadata = null;

  async function getWrappingKey() {
    let key = await storage.getCredential(WRAPPING_KEY_ID);
    if (key) return key;
    if (!cryptoRef?.subtle || typeof cryptoRef.getRandomValues !== "function") {
      throw new ApiRequestError("This browser does not support encrypted local credential storage. Open RoleForge in a supported browser.", { code: "ACCOUNT_SECURE_STORAGE_UNAVAILABLE" });
    }
    key = await cryptoRef.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
    await storage.saveCredential(WRAPPING_KEY_ID, key);
    return key;
  }

  async function encrypt(value) {
    if (!cryptoRef?.subtle) throw new ApiRequestError("Encrypted local credential storage is unavailable.", { code: "ACCOUNT_SECURE_STORAGE_UNAVAILABLE" });
    const key = await getWrappingKey();
    const iv = cryptoRef.getRandomValues(new Uint8Array(12));
    const encrypted = await cryptoRef.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(value));
    return { version: 1, iv: Array.from(iv), ciphertext: Array.from(new Uint8Array(encrypted)) };
  }

  async function decrypt(record) {
    if (!record || record.version !== 1 || !Array.isArray(record.iv) || !Array.isArray(record.ciphertext)) return null;
    const key = await storage.getCredential(WRAPPING_KEY_ID);
    if (!cryptoRef?.subtle) throw new ApiRequestError('Secure storage unavailable; saved key preserved.', { code: 'ACCOUNT_SECURE_STORAGE_UNAVAILABLE' });
    if (!key) throw new ApiRequestError('Local wrapping key unavailable; saved credential preserved.', { code: 'ACCOUNT_WRAPPING_KEY_UNAVAILABLE' });
    try {
      const plain = await cryptoRef.subtle.decrypt({ name: "AES-GCM", iv: new Uint8Array(record.iv) }, key, new Uint8Array(record.ciphertext));
      return new TextDecoder().decode(plain);
    } catch { return null; }
  }

  return Object.freeze({
    get status() {
      return Object.freeze({ active: activeKey !== null, label: metadata?.label || "", limit: metadata?.limit ?? null, limitRemaining: metadata?.limitRemaining ?? null });
    },
    async initialize() {
      const record = await storage.getCredential(CREDENTIAL_ID);
      if (!record) return this.status;
      const restored = await decrypt(record.encrypted);
      if (!restored || !/^sk-or-v1-[a-f0-9]{64}$/.test(restored)) {
        await storage.deleteCredential(CREDENTIAL_ID);
        activeKey = null; metadata = null;
        return this.status;
      }
      activeKey = restored;
      metadata = Object.freeze({
        label: typeof record.label === "string" ? record.label : "OpenRouter key",
        limit: Number.isFinite(record.limit) ? record.limit : null,
        limitRemaining: Number.isFinite(record.limitRemaining) ? record.limitRemaining : null
      });
      return this.status;
    },
    async activate(input) {
      const key = typeof input === "string" ? input.trim() : "";
      if (!/^sk-or-v1-[a-f0-9]{64}$/i.test(key)) {
        throw new ApiRequestError("Enter a valid OpenRouter API key.", { code: "ACCOUNT_INVALID_KEY_FORMAT" });
      }
      const result = await validator(key);
      if (!result || result.valid !== true) throw new ApiRequestError("OpenRouter did not confirm this API key.", { code: "ACCOUNT_KEY_REJECTED" });
      const nextMetadata = {
        label: typeof result.label === "string" ? result.label.slice(0, 80) : "OpenRouter key",
        limit: Number.isFinite(result.limit) ? result.limit : null,
        limitRemaining: Number.isFinite(result.limitRemaining) ? result.limitRemaining : null
      };
      const encrypted = await encrypt(key);
      await storage.saveCredential(CREDENTIAL_ID, { encrypted, ...nextMetadata });
      const saved = await storage.getCredential(CREDENTIAL_ID);
      const verified = await decrypt(saved?.encrypted);
      if (verified !== key) throw new ApiRequestError('The key was validated, but encrypted local save verification failed. Check browser storage permissions and available device space.', { code: 'ACCOUNT_PERSISTENCE_VERIFICATION_FAILED' });
      activeKey = key;
      metadata = Object.freeze(nextMetadata);
      return this.status;
    },
    async deactivate() {
      await storage.deleteCredential(CREDENTIAL_ID);
      activeKey = null;
      metadata = null;
      return this.status;
    },
    async createChatCompletion(options = {}) {
      if (!activeKey) throw new ApiRequestError("Activate an OpenRouter API key in Settings first.", { code: "ACCOUNT_NOT_ACTIVE" });
      if (!apiClient || typeof apiClient.createChatCompletion !== "function") {
        throw new ApiRequestError("The API service is unavailable.", { code: "ACCOUNT_API_UNAVAILABLE" });
      }
      return apiClient.createChatCompletion({ ...options, apiKey: activeKey });
    }
  });
}
