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
  const providerMessage = typeof payload?.error?.message === "string"
    ? payload.error.message
    : "";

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
    return new ApiRequestError(providerMessage || "The AI provider rejected the request.", {
      code: "API_PROVIDER_REJECTED_REQUEST", status
    });
  }
  return new ApiRequestError("The AI provider returned an unexpected response.", {
    code: "API_UNEXPECTED_RESPONSE", status
  });
}
