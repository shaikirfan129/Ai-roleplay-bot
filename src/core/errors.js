export class AppError extends Error {
  constructor(message, { code = "APP_ERROR", cause } = {}) {
    super(message, { cause });
    this.name = "AppError";
    this.code = code;
  }
}

export function reportError(error, { source = "unknown" } = {}) {
  const normalized = error instanceof Error
    ? error
    : new Error(String(error));

  const detail = Object.freeze({
    source,
    name: normalized.name,
    message: normalized.message,
    code: normalized.code || "UNEXPECTED_ERROR",
    timestamp: new Date().toISOString()
  });

  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("roleforge:error", { detail }));
  }

  return detail;
}