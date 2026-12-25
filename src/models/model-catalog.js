import { ApiRequestError } from "../api/api-errors.js";

export const OPENROUTER_MODELS_ENDPOINT = "https://openrouter.ai/api/v1/models?endpoints=%2Fapi%2Fv1%2Fchat%2Fcompletions&limit=1000";

function optionalText(value) {
  return typeof value === "string" && value.trim() ? value.trim() : "";
}

function optionalNumber(value) {
  const number = typeof value === "number" ? value : Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
}

function normalizePrice(value) {
  if (value === undefined || value === null || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
}

export function normalizeModel(record) {
  if (!record || typeof record !== "object" || Array.isArray(record)) return null;
  const id = optionalText(record.id);
  const name = optionalText(record.name);
  if (!id || !name || id.length > 240 || name.length > 240) return null;
  const architecture = record.architecture && typeof record.architecture === "object"
    ? record.architecture : {};
  const pricing = record.pricing && typeof record.pricing === "object"
    ? record.pricing : {};
  const modalities = (value) => Array.isArray(value)
    ? [...new Set(value.filter((item) => typeof item === "string" && item.trim()).map((item) => item.trim().toLowerCase()))]
    : [];
  return Object.freeze({
    id,
    name,
    description: optionalText(record.description).slice(0, 1200),
    contextLength: optionalNumber(record.context_length),
    inputModalities: modalities(architecture.input_modalities),
    outputModalities: modalities(architecture.output_modalities),
    promptPrice: normalizePrice(pricing.prompt),
    completionPrice: normalizePrice(pricing.completion),
    supportsTools: Array.isArray(record.supported_parameters) && record.supported_parameters.includes("tools")
  });
}

export function normalizeModelCatalog(payload) {
  if (!payload || !Array.isArray(payload.data)) {
    throw new ApiRequestError("The model catalogue returned an invalid response.", { code: "MODEL_CATALOG_INVALID_RESPONSE" });
  }
  return payload.data.map(normalizeModel).filter(Boolean);
}

export function createModelCatalogClient({
  fetchImpl = globalThis.fetch,
  endpoint = OPENROUTER_MODELS_ENDPOINT,
  timeoutMs = 30000
} = {}) {
  if (typeof fetchImpl !== "function") throw new TypeError("A Fetch-compatible implementation is required.");
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) throw new TypeError("Timeout must be a positive finite number.");

  return Object.freeze({
    async list({ signal } = {}) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), timeoutMs);
      const abort = () => controller.abort();
      if (signal?.aborted) abort();
      else signal?.addEventListener("abort", abort, { once: true });
      try {
        const response = await fetchImpl(endpoint, {
          method: "GET",
          headers: { Accept: "application/json" },
          signal: controller.signal
        });
        if (!response.ok) {
          const status = Number(response.status) || 0;
          throw new ApiRequestError(
            status >= 500 ? "OpenRouter's model catalogue is temporarily unavailable." :
              status === 429 ? "The model catalogue rate limit was reached. Try again later." :
                "Could not load the OpenRouter model catalogue.",
            { code: status === 429 ? "MODEL_CATALOG_RATE_LIMITED" : "MODEL_CATALOG_REQUEST_FAILED", status, retryable: status === 429 || status >= 500 }
          );
        }
        let payload;
        try { payload = await response.json(); }
        catch (cause) {
          throw new ApiRequestError("The model catalogue returned invalid JSON.", { code: "MODEL_CATALOG_INVALID_RESPONSE", cause });
        }
        return normalizeModelCatalog(payload);
      } catch (error) {
        if (error instanceof ApiRequestError) throw error;
        if (controller.signal.aborted) {
          throw new ApiRequestError(signal?.aborted ? "Catalogue loading was cancelled." : "The model catalogue request timed out.", {
            code: signal?.aborted ? "MODEL_CATALOG_CANCELLED" : "MODEL_CATALOG_TIMEOUT", retryable: true, cause: error
          });
        }
        throw new ApiRequestError("Could not reach OpenRouter's model catalogue. Check your connection and try again.", {
          code: "MODEL_CATALOG_NETWORK_ERROR", retryable: true, cause: error
        });
      } finally {
        clearTimeout(timeout);
        signal?.removeEventListener("abort", abort);
      }
    }
  });
}
