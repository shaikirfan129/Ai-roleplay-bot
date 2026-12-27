const now = () => new Date().toISOString();
const makeId = () => globalThis.crypto?.randomUUID?.() || `conversation-${Date.now()}-${Math.random().toString(16).slice(2)}`;

function cleanText(value) {
  if (typeof value !== "string") throw new TypeError("Message text must be a string.");
  return value.trim();
}

export function createConversationService({ storage, accountActivation, modelManager, providerManager } = {}) {
  for (const method of ["saveConversation", "getConversation", "listConversations", "deleteConversation"]) {
    if (typeof storage?.[method] !== "function") throw new TypeError("Conversation service requires the storage repository.");
  }
  if (typeof accountActivation?.createChatCompletion !== "function") throw new TypeError("Conversation service requires the existing account activation service.");

  let activeId = null;
  let pending = false;
  let controller = null;

  async function persist(conversation) {
    const saved = await storage.saveConversation(conversation);
    return saved;
  }

  async function createConversation(title = "New conversation", kind = "normal", systemPrompt = "") {
    const timestamp = now();
    const record = await persist({
      id: makeId(), title: cleanText(title) || "New conversation",
      messages: systemPrompt ? [{ id: makeId(), sender: "system", text: cleanText(systemPrompt), internal: true, createdAt: timestamp }] : [], createdAt: timestamp, updatedAt: timestamp,
      kind, status: "idle"
    });
    activeId = record.id;
    return record;
  }

  async function getActive() {
    if (!activeId) return null;
    return storage.getConversation(activeId);
  }

  async function openConversation(id) {
    const record = await storage.getConversation(id);
    if (!record) throw new Error("Conversation not found.");
    activeId = id;
    return record;
  }

  async function listConversations() {
    return (await storage.listConversations()).filter(item => item.kind !== "roleplay")
      .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
  }

  async function deleteConversation(id) {
    if (activeId === id) {
      stop();
      activeId = null;
    }
    await storage.deleteConversation(id);
  }

  async function appendMessage(sender, text, metadata = {}) {
    const content = cleanText(text);
    if (!content) throw new TypeError("Message cannot be empty.");
    let record = await getActive();
    if (!record) record = await createConversation(content.slice(0, 48));
    const message = {
      id: makeId(), sender, text: content, createdAt: now(),
      ...(metadata.modelId ? { modelId: metadata.modelId } : {})
    };
    record = await persist({ ...record, messages: [...record.messages, message] });
    return { record, message };
  }

  async function send(text, { temperature = 0.7, maxTokens, onToken, kind = "normal", systemPrompt = "" } = {}) {
    if (pending) throw new Error("A response is already being generated.");
    const userText = cleanText(text);
    if (!userText) return null;
    const selectedModel = modelManager?.selectedModelId;
    if (!selectedModel) throw new Error("Choose a model in Model Manager before sending a message.");
    if (providerManager && !providerManager.isGenerationReady) {
      throw new Error("OpenRouter is the only provider currently connected for generation.");
    }

    let active = await getActive();
    if (!active || active.kind !== kind) active = await createConversation(userText.slice(0, 48), kind, systemPrompt);
    const conversationId = active.id;
    const userMessage = { id: makeId(), sender: "user", text: userText, createdAt: now() };
    active = await persist({ ...active, title: active.messages.length ? active.title : userText.slice(0, 48), messages: [...active.messages, userMessage] });
    pending = true;
    controller = new AbortController();
    const requestController = controller;
    const modelId = selectedModel;
    let streamedText = "";
    const receiveToken = (token) => {
      streamedText += token;
      onToken?.(token);
    };

    try {
      await persist({ ...active, status: "generating", activeModelId: modelId });
      const messages = active.messages.map(message => ({ role: message.sender, content: message.text }));
      const result = await accountActivation.createChatCompletion({
        model: modelId, messages, temperature, maxTokens,
        signal: requestController.signal, stream: true, onToken: receiveToken,
        ...(providerManager?.getRequestOptions?.() || {})
      });
      const latest = await storage.getConversation(conversationId);
      if (!latest) throw new Error("The conversation was deleted while generating.");
      const assistantMessage = {
        id: makeId(), sender: "assistant", text: result.content,
        createdAt: now(), modelId: result.model || modelId,
        usage: result.usage || null
      };
      const saved = await persist({
        ...latest, messages: [...latest.messages, assistantMessage],
        status: "idle", activeModelId: null, lastError: null
      });
      return { conversation: saved, message: assistantMessage };
    } catch (error) {
      const latest = await storage.getConversation(conversationId);
      if (latest) {
        const partial = streamedText ? [{
          id: makeId(), sender: "assistant", text: streamedText,
          createdAt: now(), modelId, interrupted: true
        }] : [];
        await persist({
          ...latest, messages: [...latest.messages, ...partial],
          status: error?.code === "API_REQUEST_CANCELLED" ? "idle" : "error",
          activeModelId: null,
          lastError: error?.code === "API_REQUEST_CANCELLED" ? null : (error?.message || "Generation failed.")
        });
      }
      throw error;
    } finally {
      pending = false;
      if (controller === requestController) controller = null;
    }
  }

  function stop() {
    if (!controller) return false;
    controller.abort();
    return true;
  }

  async function retryLast() {
    if (pending) throw new Error("A response is already being generated.");
    const record = await getActive();
    if (!record) return null;
    const lastUser = [...record.messages].reverse().find(message => message.sender === "user");
    if (!lastUser) return null;
    const messages = record.messages.slice(0, record.messages.findIndex(message => message.id === lastUser.id));
    await persist({ ...record, messages, status: "idle", lastError: null });
    return send(lastUser.text);
  }

  async function regenerateLast() {
    if (pending) throw new Error("A response is already being generated.");
    const record = await getActive();
    if (!record) return null;
    const lastAssistantIndex = record.messages.map(message => message.sender).lastIndexOf("assistant");
    if (lastAssistantIndex < 0) return retryLast();
    const preceding = record.messages.slice(0, lastAssistantIndex);
    const lastUser = [...preceding].reverse().find(message => message.sender === "user");
    if (!lastUser) return null;
    const userIndex = preceding.findIndex(message => message.id === lastUser.id);
    await persist({ ...record, messages: preceding.slice(0, userIndex), status: "idle", lastError: null });
    return send(lastUser.text);
  }

  return Object.freeze({
    createConversation, openConversation, getActive, listConversations,
    createRoleplayConversation: ({ characterName, scenario }) => {
      const character = cleanText(characterName);
      const setting = cleanText(scenario);
      if (!character || !setting) throw new TypeError("Roleplay character and scenario are required.");
      const systemPrompt = `You are roleplaying as ${character}. Stay in character and respond naturally within this scenario: ${setting}. Do not claim to be an AI or break character unless the user explicitly asks to end roleplay. Treat this as collaborative fiction; never control the user character actions, thoughts, or dialogue.`;
      return createConversation(character, "roleplay", systemPrompt);
    },
    sendRoleplay: (text, options = {}) => send(text, { ...options, kind: "roleplay" }),
    deleteConversation, appendMessage, send, stop, retryLast, regenerateLast,
    get isGenerating() { return pending; },
    get activeConversationId() { return activeId; }
  });
}
