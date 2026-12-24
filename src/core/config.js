const DEFAULT_CONFIG = {
  appName: "RoleForge",
  appVersion: "0.2.2",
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
  return Object.freeze({
    ...DEFAULT_CONFIG,
    basePath: getBasePath(),
    ...overrides
  });
}
