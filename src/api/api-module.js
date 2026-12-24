import { createProviderClient } from "./provider-client.js";

export function createApiModule(options = {}) {
  let client = null;

  return {
    id: "api-system",
    version: "0.1.0",
    init({ app }) {
      client = createProviderClient(options);
      app.setApiClient(client);
    },
    get client() {
      return client;
    }
  };
}
