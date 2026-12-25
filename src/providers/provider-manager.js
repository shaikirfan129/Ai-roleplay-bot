export const PROVIDER_SETTING = "providerManager.configuration";

export const BUILT_IN_PROVIDERS = Object.freeze([
  Object.freeze({
    id: "openrouter",
    name: "OpenRouter",
    kind: "openai-compatible",
    endpoint: "https://openrouter.ai/api/v1/chat/completions",
    status: "supported",
    description: "OpenRouter's hosted model catalogue and API."
  }),
  Object.freeze({
    id: "custom-openai-compatible",
    name: "Custom OpenAI-compatible",
    kind: "openai-compatible",
    endpoint: "",
    status: "configuration-only",
    description: "Configure a compatible endpoint. Credential activation for custom providers is not available yet."
  })
]);

function normalizeEndpoint(value, { allowLocalhost = true } = {}) {
  if (typeof value !== "string" || !value.trim()) {
    throw new TypeError("Enter a provider endpoint URL.");
  }
  let url;
  try { url = new URL(value.trim()); } catch {
    throw new TypeError("Enter a valid provider endpoint URL.");
  }
  const local = allowLocalhost && ["localhost", "127.0.0.1"].includes(url.hostname);
  if (url.protocol !== "https:" && !(url.protocol === "http:" && local)) {
    throw new TypeError("Provider endpoints must use HTTPS. HTTP is allowed only for localhost.");
  }
  if (url.username || url.password || url.search || url.hash) {
    throw new TypeError("Provider endpoint must not contain credentials, query parameters or fragments.");
  }
  return url.toString().replace(/\/$/, "");
}

function normalizeConfiguration(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  if (value.providerId === "openrouter") {
    return Object.freeze({ providerId: "openrouter", customEndpoint: "" });
  }
  if (value.providerId === "custom-openai-compatible") {
    try {
      return Object.freeze({
        providerId: "custom-openai-compatible",
        customEndpoint: normalizeEndpoint(value.customEndpoint)
      });
    } catch { return null; }
  }
  return null;
}

export function createProviderManager({ storage } = {}) {
  if (!storage || typeof storage.getSetting !== "function" || typeof storage.setSetting !== "function") {
    throw new TypeError("Provider Manager requires the RoleForge settings storage service.");
  }
  let configuration = Object.freeze({ providerId: "openrouter", customEndpoint: "" });

  return Object.freeze({
    get providers() { return BUILT_IN_PROVIDERS.map((provider) => ({ ...provider })); },
    get configuration() { return { ...configuration }; },
    get selectedProvider() {
      return BUILT_IN_PROVIDERS.find((provider) => provider.id === configuration.providerId) || BUILT_IN_PROVIDERS[0];
    },
    get isGenerationReady() { return configuration.providerId === "openrouter"; },
    async initialize() {
      const saved = normalizeConfiguration(await storage.getSetting(PROVIDER_SETTING));
      configuration = saved || Object.freeze({ providerId: "openrouter", customEndpoint: "" });
      return this;
    },
    async select(providerId) {
      if (providerId === "openrouter") {
        configuration = Object.freeze({ providerId: "openrouter", customEndpoint: "" });
      } else if (providerId === "custom-openai-compatible") {
        const currentEndpoint = configuration.providerId === providerId ? configuration.customEndpoint : "";
        configuration = Object.freeze({ providerId, customEndpoint: currentEndpoint });
      } else {
        throw new TypeError("Choose a supported provider.");
      }
      await storage.setSetting(PROVIDER_SETTING, { ...configuration });
      return this.configuration;
    },
    async setCustomEndpoint(endpoint) {
      const customEndpoint = normalizeEndpoint(endpoint);
      configuration = Object.freeze({ providerId: "custom-openai-compatible", customEndpoint });
      await storage.setSetting(PROVIDER_SETTING, { ...configuration });
      return this.configuration;
    },
    getRequestOptions() {
      if (configuration.providerId === "openrouter") return Object.freeze({ endpoint: BUILT_IN_PROVIDERS[0].endpoint });
      if (!configuration.customEndpoint) {
        throw new Error("Configure a custom provider endpoint before using this provider.");
      }
      throw new Error("Custom provider credential activation is not available yet. OpenRouter remains the only active provider.");
    }
  });
}
