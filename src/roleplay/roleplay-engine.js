import { buildRoleplayMessages } from "./prompt-builder.js";

function requireService(service, method, label) {
  if (!service || typeof service[method] !== "function") {
    throw new TypeError(`Roleplay Engine requires ${label}.`);
  }
}

function requireId(value, label) {
  if (typeof value !== "string" || !value.trim()) {
    throw new TypeError(`${label} must be a non-empty string.`);
  }
  return value.trim();
}

function cloneMessages(messages) {
  return messages.map((message) => ({ sender: message.sender, text: message.text }));
}

export function createRoleplayEngine({
  storage,
  accountActivation,
  modelManager,
  providerManager,
  idFactory = () => globalThis.crypto.randomUUID(),
  now = () => new Date().toISOString()
} = {}) {
  requireService(storage, "saveConversation", "the conversation storage service");
  requireService(storage, "getConversation", "the conversation storage service");
  requireService(accountActivation, "createChatCompletion", "the account activation service");
  if (!modelManager || !("selectedModelId" in modelManager)) {
    throw new TypeError("Roleplay Engine requires the Model Manager service.");
  }
  requireService(providerManager, "getRequestOptions", "the Provider Manager service");
  if (typeof idFactory !== "function" || typeof now !== "function") {
    throw new TypeError("Roleplay Engine requires valid ID and clock functions.");
  }

  let activeSession = null;
  let sending = false;

  async function persist(session) {
    session.updatedAt = now();
    await storage.saveConversation({
      ...session,
      messages: cloneMessages(session.messages)
    });
    return getSession();
  }

  function getSession() {
    if (!activeSession) return null;
    return Object.freeze({
      ...activeSession,
      character: Object.freeze({ ...activeSession.character }),
      messages: Object.freeze(cloneMessages(activeSession.messages))
    });
  }

  function validateCharacter(character) {
    if (!character || typeof character !== "object" || Array.isArray(character)) {
      throw new TypeError("Choose a character before starting roleplay.");
    }
    const name = requireId(character.name, "Character name");
    return {
      id: typeof character.id === "string" ? character.id : "",
      name,
      visualCrf: character.visualCrf || "",
      behaviourCrf: character.behaviourCrf || "",
      loreCrf: character.loreCrf || ""
    };
  }

  return Object.freeze({
    get activeSession() { return getSession(); },
    get isSending() { return sending; },

    async start({ character, scenario, state = "" } = {}) {
      const selectedCharacter = validateCharacter(character);
      const scene = requireId(scenario, "Scenario");
      if (sending) throw new Error("Wait for the current roleplay response to finish.");
      const timestamp = now();
      activeSession = {
        id: requireId(idFactory(), "Generated session ID"),
        mode: "roleplay",
        title: `Roleplay with ${selectedCharacter.name}`,
        character: selectedCharacter,
        scenario: scene,
        state: typeof state === "string" ? state : "",
        messages: [],
        createdAt: timestamp,
        updatedAt: timestamp
      };
      await persist(activeSession);
      return getSession();
    },

    async resume(conversationId) {
      if (sending) throw new Error("Wait for the current roleplay response to finish.");
      const id = requireId(conversationId, "Conversation ID");
      const saved = await storage.getConversation(id);
      if (!saved || saved.mode !== "roleplay") {
        throw new Error("The requested saved roleplay session could not be found.");
      }
      const character = validateCharacter(saved.character);
      const scenario = requireId(saved.scenario, "Saved scenario");
      const messages = Array.isArray(saved.messages) ? cloneMessages(saved.messages) : [];
      activeSession = {
        ...saved,
        mode: "roleplay",
        character,
        scenario,
        state: typeof saved.state === "string" ? saved.state : "",
        messages
      };
      return getSession();
    },

    async updateContext({ scenario, state } = {}) {
      if (!activeSession) throw new Error("Start or resume a roleplay session first.");
      if (sending) throw new Error("Wait for the current roleplay response to finish.");
      if (scenario !== undefined) activeSession.scenario = requireId(scenario, "Scenario");
      if (state !== undefined) {
        if (typeof state !== "string") throw new TypeError("Character state must be text.");
        activeSession.state = state;
      }
      return persist(activeSession);
    },

    async sendMessage(text) {
      if (!activeSession) throw new Error("Start or resume a roleplay session first.");
      if (sending) throw new Error("A roleplay response is already in progress.");
      const userText = requireId(text, "Message");
      const model = requireId(modelManager.selectedModelId, "Selected model");
      const providerOptions = providerManager.getRequestOptions();
      sending = true;
      activeSession.messages.push({ sender: "user", text: userText });
      try {
        await persist(activeSession);
        const response = await accountActivation.createChatCompletion({
          ...providerOptions,
          model,
          messages: buildRoleplayMessages({
            character: activeSession.character,
            scenario: activeSession.scenario,
            state: activeSession.state,
            transcript: activeSession.messages
          })
        });
        if (!response || typeof response.content !== "string" || !response.content.trim()) {
          throw new Error("The AI provider returned an empty roleplay response.");
        }
        activeSession.messages.push({ sender: "assistant", text: response.content });
        await persist(activeSession);
        return Object.freeze({ session: getSession(), response });
      } finally {
        sending = false;
      }
    }
  });
}
