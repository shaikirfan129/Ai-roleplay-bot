import { createCredentialSession } from "./credential-session.js";
import { createOpenRouterKeyValidator } from "./openrouter-key-validator.js";

export function createAccountModule({ fetchImpl, endpoint, cryptoRef } = {}) {
  let account = null;
  return {
    id: "account-api-activation",
    version: "0.2.0",
    async init({ app }) {
      account = createCredentialSession({
        validator: createOpenRouterKeyValidator({ fetchImpl, endpoint }),
        apiClient: app.apiClient,
        storage: app.storage,
        cryptoRef
      });
      await account.initialize();
      app.setAccountActivation(account);
    },
    get account() { return account; }
  };
}
