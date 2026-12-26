export class ApiRequestError extends Error {
  constructor(message, { code = "API_REQUEST_FAILED", status = 0, retryable = false, cause } = {}) {
    super(message, { cause });
    this.name = "ApiRequestError";
    this.code = code;
    this.status = status;
    this.retryable = retryable;
  }
}

export function createApiError(response, payload = {}) {
  const status = Number(response?.status) || 0;
  if (status === 401 || status === 403) {
    return new ApiRequestError("The provider rejected the API credentials or access.", {
      code: "API_AUTHENTICATION_FAILED", status
    });
  }
  if (status === 429) {
    return new ApiRequestError("The provider rate limit was reached. No automatic retry was made.", {
      code: "API_RATE_LIMITED", status, retryable: true
    });
  }
  if (status >= 500) {
    return new ApiRequestError("The AI provider is temporarily unavailable.", {
      code: "API_PROVIDER_UNAVAILABLE", status, retryable: true
    });
  }
  if (status >= 400) {
    const detail = typeof payload?.error?.message === "string" ? payload.error.message.trim().slice(0, 400) : "";
    const providerCode = typeof payload?.error?.code === "string" ? payload.error.code.trim().slice(0, 80) : "";
    const message = detail ? `OpenRouter rejected the request (${status}): ${detail}${providerCode ? ` [${providerCode}]` : ""}` : `OpenRouter rejected the request (HTTP ${status}). Check the selected free model and account limits.`;
    return new ApiRequestError(message, { code: "API_PROVIDER_REJECTED_REQUEST", status });
  }
  return new ApiRequestError("The AI provider returned an unexpected response.", {
    code: "API_UNEXPECTED_RESPONSE", status
  });
}
