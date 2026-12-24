const DEFAULT_CONFIG = {
  appName: "RoleForge",
  appVersion: "0.1.0",
  defaultRoute: "/",
  serviceWorkerPath: "./service-worker.js"
};

export function loadConfig(overrides = {}) {
  return Object.freeze({
    ...DEFAULT_CONFIG,
    ...overrides
  });
}