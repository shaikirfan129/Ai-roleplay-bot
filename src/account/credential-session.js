import { ApiRequestError } from "../api/api-errors.js";

export function createCredentialSession({ validator, apiClient } = {}) {
  if (typeof validator !== "function") throw new TypeError("A credential validator is required.");
  let activeKey = null;
  let metadata = null;

  return Object.freeze({
    get status() {
      return Object.freeze({ active: activeKey !== null, label: metadata?.label || "", limit: metadata?.limit ?? null, limitRemaining: metadata?.limitRemaining ?? null });
    },
    async activate(key) {
      if (typeof key !== "string" || !/^sk-or-v1-[a-f0-9]{64}$/.test(key)) {
        throw new ApiRequestError("Enter a valid OpenRouter API key.", { code: "ACCOUNT_INVALID_KEY_FORMAT" });
      }
      const result = await validator(key);
      if (!result || result.valid !== true) throw new ApiRequestError("OpenRouter did not confirm this API key.", { code: "ACCOUNT_KEY_REJECTED" });
      activeKey = key;
      metadata = Object.freeze({
        label: typeof result.label === "string" ? result.label.slice(0, 80) : "OpenRouter key",
        limit: Number.isFinite(result.limit) ? result.limit : null,
        limitRemaining: Number.isFinite(result.limitRemaining) ? result.limitRemaining : null
      });
      return this.status;
    },
    deactivate() {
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
