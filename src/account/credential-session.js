import { ApiRequestError } from "../api/api-errors.js";

const CREDENTIAL_ID = "openrouter-api-key";
const NATIVE_BRIDGE = "RoleForgeSecureStorage";

/**
 * StoryForge-compatible local key adapter.
 * Browser PWA: dedicated IndexedDB credential record.
 * Capacitor APK: requires a native Keystore-backed bridge; never silently
 * falls back to browser storage in a native runtime.
 */
export function createCredentialSession({ validator, apiClient, storage, cryptoRef, platformRef = globalThis } = {}) {
  if (!storage || typeof storage.getCredential !== "function" ||
      typeof storage.saveCredential !== "function" || typeof storage.deleteCredential !== "function") {
    throw new TypeError("Credential session requires persistent local credential storage.");
  }

  let activeKey = null;
  let metadata = null;

  function nativeBridge() {
    const bridge = platformRef?.[NATIVE_BRIDGE];
    if (!bridge || typeof bridge.get !== "function" ||
        typeof bridge.set !== "function" || typeof bridge.remove !== "function") return null;
    return bridge;
  }

  function isNative() {
    return !!(platformRef?.Capacitor &&
      typeof platformRef.Capacitor.isNativePlatform === "function" &&
      platformRef.Capacitor.isNativePlatform());
  }

  async function getSavedKey() {
    if (isNative()) {
      const bridge = nativeBridge();
      if (!bridge) throw new ApiRequestError(
        "Secure Android storage is not installed in this APK build yet.",
        { code: "ACCOUNT_NATIVE_STORAGE_UNAVAILABLE" }
      );
      return (await bridge.get(CREDENTIAL_ID)) || "";
    }
    return (await storage.getCredential(CREDENTIAL_ID)) || "";
  }

  async function saveKey(value) {
    if (isNative()) {
      const bridge = nativeBridge();
      if (!bridge) throw new ApiRequestError(
        "Secure Android storage is not installed in this APK build yet.",
        { code: "ACCOUNT_NATIVE_STORAGE_UNAVAILABLE" }
      );
      await bridge.set(CREDENTIAL_ID, value);
      return;
    }
    await storage.saveCredential(CREDENTIAL_ID, value);
  }

  async function removeKey() {
    if (isNative()) {
      const bridge = nativeBridge();
      if (!bridge) throw new ApiRequestError(
        "Secure Android storage is not installed in this APK build yet.",
        { code: "ACCOUNT_NATIVE_STORAGE_UNAVAILABLE" }
      );
      await bridge.remove(CREDENTIAL_ID);
      return;
    }
    await storage.deleteCredential(CREDENTIAL_ID);
  }

  return Object.freeze({
    get status() {
      return Object.freeze({
        active: activeKey !== null,
        label: metadata?.label || "",
        limit: metadata?.limit ?? null,
        limitRemaining: metadata?.limitRemaining ?? null
      });
    },

    async initialize() {
      const saved = await getSavedKey();
      if (!saved) {
        activeKey = null;
        metadata = null;
        return this.status;
      }
      activeKey = saved;
      metadata = Object.freeze({ label: "Saved on this device", limit: null, limitRemaining: null });
      return this.status;
    },

    async activate(input) {
      const key = typeof input === "string" ? input.trim() : "";
      if (!key) throw new ApiRequestError("Paste your OpenRouter API key first.", { code: "ACCOUNT_INVALID_KEY_FORMAT" });

      // Match StoryForge: persistence is independent from provider validation.
      // A dummy/test key can be stored and exercised against a mocked API.
      await saveKey(key);
      const saved = await getSavedKey();
      if (saved !== key) {
        throw new ApiRequestError("The browser did not confirm the saved API key. Check site storage permissions and available device space.", {
          code: "ACCOUNT_PERSISTENCE_VERIFICATION_FAILED"
        });
      }

      activeKey = saved;
      metadata = Object.freeze({ label: "Saved on this device", limit: null, limitRemaining: null });
      return this.status;
    },

    async deactivate() {
      await removeKey();
      activeKey = null;
      metadata = null;
      return this.status;
    },

    async createChatCompletion(options = {}) {
      // Re-read storage for each request, matching StoryForge's request flow.
      const key = await getSavedKey();
      if (!key) {
        activeKey = null;
        metadata = null;
        throw new ApiRequestError("No OpenRouter API key is saved on this device. Add it in Settings.", { code: "ACCOUNT_NOT_ACTIVE" });
      }
      activeKey = key;
      if (!apiClient || typeof apiClient.createChatCompletion !== "function") {
        throw new ApiRequestError("The API service is unavailable.", { code: "ACCOUNT_API_UNAVAILABLE" });
      }
      return apiClient.createChatCompletion({ ...options, apiKey: key });
    }
  });
}
