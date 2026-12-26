export class ApiRequestError extends Error {
  constructor(message, { code = "API_REQUEST_FAILED", status = 0, retryable = false, cause } = {}) {
    super(message, { cause });
    this.name = "ApiRequestError";
    this.code = code;
    this.status = status;
    this.retryable = retryable;
  }
}

function safeProviderDetail(payload) {
  const raw = typeof payload?.error?.message === "string" ? payload.error.message :
    typeof payload?.message === "string" ? payload.message : "";
  return raw.trim()
    .replace(/Bearer\s+\S+/gi, "Bearer [redacted]")
    .replace(/sk-or-v1-[a-f0-9]{32,}/gi, "[redacted API key]")
    .replace(/[\r\n\t]+/g, " ")
    .slice(0, 320);
}

export function createApiError(response, payload = {}) {
  const status = Number(response?.status) || 0;
  const detail = safeProviderDetail(payload);
  const providerCode = typeof payload?.error?.code === "string"
    ? payload.error.code.trim().replace(/[^a-zA-Z0-9_.-]/g, "").slice(0, 60) : "";
  const suffix = detail ? `: ${detail}${providerCode ? ` [${providerCode}]` : ""}` : "";

  if (status === 401 || status === 403) {
    return new ApiRequestError(`OpenRouter rejected authentication or access (HTTP ${status})${suffix}. Check that this is the correct active API key and that it has permission to use the selected model.`, {
      code: "API_AUTHENTICATION_FAILED", status
    });
  }
  if (status === 402) {
    return new ApiRequestError(`OpenRouter reports insufficient credits or a payment restriction (HTTP 402)${suffix}. Check the key's credit balance and the selected model's availability.`, {
      code: "API_INSUFFICIENT_CREDITS", status
    });
  }
  if (status === 404) {
    return new ApiRequestError(`OpenRouter could not find the selected model or route (HTTP 404)${suffix}. Refresh Model Manager and select another available free model.`, {
      code: "API_MODEL_UNAVAILABLE", status
    });
  }
  if (status === 429) {
    return new ApiRequestError(`OpenRouter rate limit reached (HTTP 429)${suffix}. Wait before trying again.`, {
      code: "API_RATE_LIMITED", status, retryable: true
    });
  }
  if (status >= 500) {
    return new ApiRequestError(`OpenRouter is temporarily unavailable (HTTP ${status})${suffix}.`, {
      code: "API_PROVIDER_UNAVAILABLE", status, retryable: true
    });
  }
  if (status >= 400) {
    return new ApiRequestError(`OpenRouter rejected the request (HTTP ${status})${suffix || ". Check the selected model and request settings."}`, {
      code: "API_PROVIDER_REJECTED_REQUEST", status
    });
  }
  return new ApiRequestError(`OpenRouter returned an unexpected response (HTTP ${status})${suffix}.`, {
    code: "API_UNEXPECTED_RESPONSE", status
  });
}
