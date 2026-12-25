import { ApiRequestError } from "../api/api-errors.js";

export const OPENROUTER_KEY_INFO_ENDPOINT = "https://openrouter.ai/api/v1/key";

export function createOpenRouterKeyValidator({ fetchImpl = globalThis.fetch, endpoint = OPENROUTER_KEY_INFO_ENDPOINT } = {}) {
  if (typeof fetchImpl !== "function") throw new TypeError("A Fetch-compatible implementation is required.");
  return async function validateKey(key) {
    let response;
    try {
      response = await fetchImpl(endpoint, {
        method: "GET",
        headers: { Authorization: `Bearer ${key}`, Accept: "application/json" },
        cache: "no-store"
      });
    } catch (cause) {
      throw new ApiRequestError("Could not reach OpenRouter. Check your connection and try again.", {
        code: "ACCOUNT_NETWORK_ERROR", retryable: true, cause
      });
    }
    if (response.status === 401 || response.status === 403) {
      throw new ApiRequestError("OpenRouter rejected this API key. Check it or create a new one.", {
        code: "ACCOUNT_KEY_REJECTED", status: response.status
      });
    }
    if (!response.ok) {
      throw new ApiRequestError(response.status === 429
        ? "OpenRouter is temporarily rate-limiting key validation."
        : "OpenRouter could not validate the key right now.", {
        code: response.status === 429 ? "ACCOUNT_RATE_LIMITED" : "ACCOUNT_PROVIDER_ERROR",
        status: response.status, retryable: response.status === 429 || response.status >= 500
      });
    }
    let payload;
    try { payload = await response.json(); } catch (cause) {
      throw new ApiRequestError("OpenRouter returned an unreadable validation response.", {
        code: "ACCOUNT_INVALID_RESPONSE", cause
      });
    }
    if (!payload?.data || typeof payload.data !== "object" || Array.isArray(payload.data)) {
      throw new ApiRequestError("OpenRouter returned an unexpected validation response.", { code: "ACCOUNT_INVALID_RESPONSE" });
    }
    return {
      valid: true,
      label: typeof payload.data.label === "string" ? payload.data.label : "OpenRouter key",
      limit: Number.isFinite(payload.data.limit) ? payload.data.limit : null,
      limitRemaining: Number.isFinite(payload.data.limit_remaining) ? payload.data.limit_remaining : null
    };
  };
}
