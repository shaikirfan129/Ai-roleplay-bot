import { createCredentialSession } from "./credential-session.js";

export function createAccountModule({ platformRef } = {}) {
  let account = null;
  return {
    id: "account-api-activation",
    version: "0.2.0",
    async init({ app }) {
      account = createCredentialSession({
        apiClient: app.apiClient,
        storage: app.storage,
        platformRef
      });
      await account.initialize();
      app.setAccountActivation(account);
    },
    get account() { return account; }
  };
}
