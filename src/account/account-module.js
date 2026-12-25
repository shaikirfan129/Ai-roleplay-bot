import { createCredentialSession } from "./credential-session.js";
import { createOpenRouterKeyValidator } from "./openrouter-key-validator.js";

export function createAccountModule({ fetchImpl, endpoint } = {}) {
  let account = null;
  return {
    id: "account-api-activation",
    version: "0.1.0",
    init({ app }) {
      account = createCredentialSession({
        validator: createOpenRouterKeyValidator({ fetchImpl, endpoint }),
        apiClient: app.apiClient
      });
      app.setAccountActivation(account);
    },
    get account() { return account; }
  };
}
