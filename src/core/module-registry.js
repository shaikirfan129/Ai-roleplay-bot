export function createModuleRegistry() {
  const modules = new Map();
  const initialized = new Set();

  function register(moduleDefinition) {
    if (!moduleDefinition || typeof moduleDefinition.id !== "string" ||
        moduleDefinition.id.trim() === "") {
      throw new TypeError("A module must have a non-empty string id.");
    }

    const { id } = moduleDefinition;
    if (modules.has(id)) {
      throw new Error(`Module already registered: ${id}`);
    }
    if (moduleDefinition.init !== undefined &&
        typeof moduleDefinition.init !== "function") {
      throw new TypeError(`Module init must be a function: ${id}`);
    }

    modules.set(id, Object.freeze({ ...moduleDefinition }));
    return () => {
      if (initialized.has(id)) {
        throw new Error(`Cannot unregister initialized module: ${id}`);
      }
      modules.delete(id);
    };
  }

  async function initializeAll(context) {
    for (const [id, definition] of modules) {
      if (initialized.has(id)) continue;
      if (definition.init) {
        await definition.init(context);
      }
      initialized.add(id);
    }
    return [...initialized];
  }

  return Object.freeze({
    register,
    initializeAll,
    get: (id) => modules.get(id) || null,
    list: () => [...modules.keys()],
    isInitialized: (id) => initialized.has(id)
  });
}