export function createRouter({ defaultRoute = "/" } = {}) {
  const routes = new Map();
  let currentRoute = null;

  function normalizePath(path) {
    if (typeof path !== "string" || path.trim() === "") {
      return defaultRoute;
    }

    const url = new URL(path, "https://roleforge.invalid");
    const normalized = url.pathname.replace(/\\/{2,}/g, "/");
    return normalized.length > 1 ? normalized.replace(/\\/$/, "") : "/";
  }

  function resolve(pathname) {
    const path = normalizePath(pathname);
    return routes.get(path) || null;
  }

  function register(path, handler) {
    const normalized = normalizePath(path);
    if (typeof handler !== "function") {
      throw new TypeError("Route handler must be a function.");
    }
    if (routes.has(normalized)) {
      throw new Error(`Route already registered: ${normalized}`);
    }
    routes.set(normalized, handler);
    return () => routes.delete(normalized);
  }

  function dispatch(pathname, { replace = false } = {}) {
    const path = normalizePath(pathname);
    const handler = resolve(path);

    if (typeof window !== "undefined" && window.history) {
      const method = replace ? "replaceState" : "pushState";
      window.history[method]({}, "", path);
    }

    currentRoute = Object.freeze({ path, handler });
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("roleforge:route-change", {
        detail: currentRoute
      }));
    }
    handler?.(currentRoute);
    return currentRoute;
  }

  function start() {
    if (typeof window === "undefined") return;
    window.addEventListener("popstate", () => {
      const path = window.location.pathname;
      const handler = resolve(path);
      currentRoute = Object.freeze({ path, handler });
      window.dispatchEvent(new CustomEvent("roleforge:route-change", {
        detail: currentRoute
      }));
      handler?.(currentRoute);
    });
    dispatch(window.location.pathname || defaultRoute, { replace: true });
  }

  return Object.freeze({
    register,
    resolve,
    navigate: (path) => dispatch(path),
    start,
    get current() {
      return currentRoute;
    }
  });
}