import { ApiRequestError, createApiError } from "./api-errors.js";

export const OPENROUTER_PROVIDER = Object.freeze({
  id: "openrouter",
  name: "OpenRouter",
  endpoint: "https://openrouter.ai/api/v1/chat/completions"
});

function requireText(value, label) {
  if (typeof value !== "string" || value.trim() === "") {
    throw new TypeError(`${label} must be a non-empty string.`);
  }
  return value.trim();
}

function validateMessages(messages) {
  if (!Array.isArray(messages) || messages.length === 0) {
    throw new TypeError("Messages must be a non-empty array.");
  }
  return messages.map((message) => {
    if (!message || !["system", "user", "assistant"].includes(message.role) ||
        typeof message.content !== "string") {
      throw new TypeError("Each message requires a supported role and string content.");
    }
    return { role: message.role, content: message.content };
  });
}

export function createProviderClient({
  fetchImpl = globalThis.fetch,
  defaultEndpoint = OPENROUTER_PROVIDER.endpoint,
  timeoutMs = 60000
} = {}) {
  if (typeof fetchImpl !== "function") {
    throw new TypeError("A Fetch-compatible implementation is required.");
  }
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
    throw new TypeError("Request timeout must be a positive finite number.");
  }

  async function createChatCompletion({
    apiKey,
    model,
    messages,
    endpoint = defaultEndpoint,
    temperature,
    maxTokens,
    signal,
    headers = {}
  } = {}) {
    const key = requireText(apiKey, "API key");
    const selectedModel = requireText(model, "Model");
    const url = requireText(endpoint, "Provider endpoint");
    let parsedEndpoint;
    try { parsedEndpoint = new URL(url); } catch {
      throw new TypeError("Provider endpoint must be a valid HTTPS URL.");
    }
    if (parsedEndpoint.protocol !== "https:" &&
        !(parsedEndpoint.protocol === "http:" && ["localhost", "127.0.0.1"].includes(parsedEndpoint.hostname))) {
      throw new TypeError("Provider endpoint must use HTTPS (HTTP is allowed only for localhost testing).");
    }
    if (!headers || typeof headers !== "object" || Array.isArray(headers)) {
      throw new TypeError("Additional headers must be an object.");
    }
    const conversation = validateMessages(messages);

    const body = { model: selectedModel, messages: conversation };
    if (temperature !== undefined) {
      if (!Number.isFinite(temperature) || temperature < 0 || temperature > 2) {
        throw new TypeError("Temperature must be a finite number between 0 and 2.");
      }
      body.temperature = temperature;
    }
    if (maxTokens !== undefined) {
      if (!Number.isInteger(maxTokens) || maxTokens <= 0) {
        throw new TypeError("Maximum tokens must be a positive integer.");
      }
      body.max_tokens = maxTokens;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(new Error("Request timed out.")), timeoutMs);
    const abortFromCaller = () => controller.abort(signal.reason);
    if (signal?.aborted) abortFromCaller();
    else signal?.addEventListener("abort", abortFromCaller, { once: true });

    try {
      const response = await fetchImpl(url, {
        method: "POST",
        headers: {
          ...headers,
          "Content-Type": "application/json",
          Authorization: `Bearer ${key}`
        },
        body: JSON.stringify(body),
        signal: controller.signal
      });

      let payload;
      try {
        payload = await response.json();
      } catch (cause) {
        if (!response.ok) throw createApiError(response);
        throw new ApiRequestError("The AI provider returned invalid JSON.", {
          code: "API_INVALID_RESPONSE", status: response.status, cause
        });
      }

      if (!response.ok) throw createApiError(response, payload);
      const content = payload?.choices?.[0]?.message?.content;
      if (typeof content !== "string") {
        throw new ApiRequestError("The AI provider response did not contain a text completion.", {
          code: "API_INVALID_RESPONSE", status: response.status
        });
      }

      return Object.freeze({
        id: typeof payload.id === "string" ? payload.id : "",
        model: typeof payload.model === "string" ? payload.model : selectedModel,
        content,
        usage: payload.usage && typeof payload.usage === "object" ? payload.usage : null
      });
    } catch (error) {
      if (error instanceof ApiRequestError || error instanceof TypeError) throw error;
      if (controller.signal.aborted) {
        throw new ApiRequestError("The AI request was cancelled or timed out.", {
          code: signal?.aborted ? "API_REQUEST_CANCELLED" : "API_REQUEST_TIMEOUT",
          retryable: true,
          cause: error
        });
      }
      throw new ApiRequestError("Could not reach the AI provider.", {
        code: "API_NETWORK_ERROR", retryable: true, cause: error
      });
    } finally {
      clearTimeout(timeout);
      signal?.removeEventListener("abort", abortFromCaller);
    }
  }

  return Object.freeze({ createChatCompletion });
}
