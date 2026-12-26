import { createConversationService } from "./conversation-service.js";

export function createConversationModule() {
  return {
    id: "conversation-system",
    version: "0.7.0",
    async init({ app }) {
      const service = createConversationService({
        storage: app.storage,
        accountActivation: app.accountActivation,
        modelManager: app.modelManager,
        providerManager: app.providerManager
      });
      app.setConversationService(service);
    }
  };
}
