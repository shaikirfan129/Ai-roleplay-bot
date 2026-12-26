import { ApiRequestError } from "../api/api-errors.js";
import { createModelCatalogClient } from "./model-catalog.js";

export const SELECTED_MODEL_SETTING = "modelManager.selectedModelId";

export function isFreeModel(model) {
  if (!model || typeof model.id !== "string") return false;
  if (model.id.toLowerCase().endsWith(":free")) return true;
  return model.promptPrice === 0 && model.completionPrice === 0;
}

export function createModelManager({ storage, catalogClient } = {}) {
  if (!storage || typeof storage.getSetting !== "function" || typeof storage.setSetting !== "function") {
    throw new TypeError("Model Manager requires the RoleForge settings storage service.");
  }
  const client = catalogClient || createModelCatalogClient();
  let models = [];
  let selectedModelId = "";
  let loaded = false;

  return Object.freeze({
    get loaded() { return loaded; },
    get selectedModelId() { return selectedModelId; },
    get selectedModel() { return models.find((model) => model.id === selectedModelId) || null; },
    list() { return [...models]; },
    search(query = "") {
      const term = String(query).trim().toLowerCase();
      if (!term) return [...models];
      return models.filter((model) => model.name.toLowerCase().includes(term) || model.id.toLowerCase().includes(term));
    },
    async initialize() {
      const saved = await storage.getSetting(SELECTED_MODEL_SETTING);
      selectedModelId = typeof saved === "string" ? saved : "";
      return this;
    },
    async refresh(options = {}) {
      const result = await client.list(options);
      models = result.filter(isFreeModel);
      loaded = true;
      if (!models.some(model => model.id === selectedModelId)) {
        selectedModelId = models[0]?.id || "";
        if (selectedModelId) await storage.setSetting(SELECTED_MODEL_SETTING, selectedModelId);
        else await storage.deleteSetting?.(SELECTED_MODEL_SETTING);
      }
      return this.list();
    },
    async select(modelId) {
      if (typeof modelId !== "string" || !models.some((model) => model.id === modelId && isFreeModel(model))) {
        throw new ApiRequestError("Choose a model from the loaded catalogue.", { code: "MODEL_SELECTION_INVALID" });
      }
      await storage.setSetting(SELECTED_MODEL_SETTING, modelId);
      selectedModelId = modelId;
      return this.selectedModel;
    },
    async clearSelection() {
      await storage.deleteSetting?.(SELECTED_MODEL_SETTING);
      selectedModelId = "";
      return null;
    }
  });
}
