export function createRouter({ defaultRoute = "/", basePath = "" } = {}) {
  const routes = new Map();
  let currentRoute = null;
  const normalizedBasePath = basePath === "/" ? "" : basePath.replace(/\/$/, "");

  function normalizePath(path) {
    if (typeof path !== "string" || path.trim() === "") return defaultRoute;

    const url = new URL(path, "https://roleforge.invalid");
    let pathname = url.pathname.replace(/\/{2,}/g, "/");

    if (normalizedBasePath &&
        (pathname === normalizedBasePath || pathname.startsWith(`${normalizedBasePath}/`))) {
      pathname = pathname.slice(normalizedBasePath.length) || "/";
    }

    return pathname.length > 1 ? pathname.replace(/\/$/, "") : "/";
  }

  function browserPath(path) {
    return normalizedBasePath ? `${normalizedBasePath}${path === "/" ? "/" : path}` : path;
  }

  function resolve(pathname) {
    return routes.get(normalizePath(pathname)) || null;
  }

  function register(path, handler) {
    const normalized = normalizePath(path);
    if (typeof handler !== "function") throw new TypeError("Route handler must be a function.");
    if (routes.has(normalized)) throw new Error(`Route already registered: ${normalized}`);
    routes.set(normalized, handler);
    return () => routes.delete(normalized);
  }

  function dispatch(pathname, { replace = false } = {}) {
    const path = normalizePath(pathname);
    const handler = routes.get(path) || null;

    if (typeof window !== "undefined" && window.history) {
      const method = replace ? "replaceState" : "pushState";
      window.history[method]({}, "", browserPath(path));
    }

    currentRoute = Object.freeze({ path, handler });
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("roleforge:route-change", { detail: currentRoute }));
    }
    handler?.(currentRoute);
    return currentRoute;
  }

  function start() {
    if (typeof window === "undefined") return;
    window.addEventListener("popstate", () => {
      dispatch(window.location.pathname, { replace: true });
    });
    dispatch(window.location.pathname || defaultRoute, { replace: true });
  }

  return Object.freeze({
    register,
    resolve,
    navigate: (path) => dispatch(path),
    start,
    get current() { return currentRoute; }
  });
}
