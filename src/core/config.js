const DEFAULT_CONFIG = {
  appName: "RoleForge",
  appVersion: "0.4.0",
  defaultRoute: "/",
  serviceWorkerPath: "./service-worker.js"
};

function getBasePath() {
  if (typeof window === "undefined") return "";
  if (window.location.hostname.endsWith("github.io")) {
    return "/Ai-roleplay-bot";
  }
  return "";
}

export function loadConfig(overrides = {}) {
  const basePath = overrides.basePath ?? getBasePath();

  return Object.freeze({
    ...DEFAULT_CONFIG,
    basePath,
    serviceWorkerPath: basePath
      ? `${basePath}/service-worker.js`
      : DEFAULT_CONFIG.serviceWorkerPath,
    ...overrides
  });
}
