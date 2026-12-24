const DEFAULT_CONFIG = {
  appName: "RoleForge",
  appVersion: "0.2.1",
  defaultRoute: "/",
  basePath: "/Ai-roleplay-bot",
  serviceWorkerPath: "./service-worker.js"
};

export function loadConfig(overrides = {}) {
  return Object.freeze({
    ...DEFAULT_CONFIG,
    ...overrides
  });
}
