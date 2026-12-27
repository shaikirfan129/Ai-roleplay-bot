import { renderHome, renderChat, renderCharacterPanel, renderNavigation, renderSimplePage, renderSettingsPage, renderAccountPage, renderModelManager, renderModelManagerPage, renderProviderManagerPage } from "./views.js";

const ROUTES = {
  home: "/",
  chat: "/chat",
  characters: "/characters",
  currentChats: "/current-chats",
  groupChat: "/group-chat",
  settings: "/settings",
  accountApi: "/settings/api",
  modelManager: "/settings/models",
  providerManager: "/settings/providers"
};

export function createUiModule() {
  let router;
  let root;
  let screen = "home";
  let messages = [];
  let roleplayStep = "";
  let characterName = "";
  let scenario = "";
  let profileImage = "";
  let gallery = [];
  let profileOpen = false;
  let activeProfileTab = "visual";
  let activeTheme = "default";
  let accountActivation = null;
  let accountMessage = "";
  let modelManager = null;
  let providerManager = null;
  let conversationService = null;
  let conversationBusy = false;
  let conversationError = "";
  let providerMessage = "";
  let modelLoading = false;
  let modelError = "";
  let modelQuery = "";

  function addMessage(sender, text) {
    messages.push({ sender, text });
  }

  function navigate(screenName) {
    screen = screenName;
    profileOpen = false;
    router.navigate(ROUTES[screenName] || ROUTES.home);
  }

  async function openChat() {
    if (screen !== "chat") {
      messages = [];
      roleplayStep = "";
      characterName = "";
      scenario = "";
      profileImage = "";
      gallery = [];
      activeTheme = "default";
      if (conversationService && roleplayStep === "") {
        conversationService.stop();
        await conversationService.createConversation();
      }
    }

    screen = "chat";
    if (conversationService && roleplayStep === "") {
      try {
        let record = await conversationService.getActive();
        if (!record) record = await conversationService.createConversation();
        messages = record.messages.map(message => ({ sender: message.sender, text: message.text }));
      } catch (error) { conversationError = error.message || "Could not open conversation."; }
    }
    if (messages.length === 0) {
      addMessage("assistant", "Hi. I'm RoleForge. What would you like to talk about?");
    }
    router.navigate(ROUTES.chat);
  }

  async function sendMessage(text) {
    const message = text.trim();
    if (!message) return;

    if (/^roleplay$/i.test(message) && roleplayStep !== "active") {
      addMessage("user", message);
      roleplayStep = "character";
      addMessage("assistant", "Which character should I become?");
      render();
      return;
    }

    if (conversationService && (roleplayStep === "" || roleplayStep === "active")) {
      conversationBusy = true;
      conversationError = "";
      const sendingConversationId = conversationService.activeConversationId;
      messages.push({ sender: "user", text: message });
      render();
      try {
        const sendOperation = roleplayStep === "active" ? conversationService.sendRoleplay(message, { onToken: (token) => {
          if (conversationService.activeConversationId !== sendingConversationId || screen !== "chat") return;
          const last = messages[messages.length - 1];
          if (!last || last.sender !== "assistant" || !last.streaming) messages.push({ sender: "assistant", text: "", streaming: true });
          messages[messages.length - 1].text += token;
          render();
        } }) : conversationService.send(message, { onToken: (token) => {
          if (conversationService.activeConversationId !== sendingConversationId || screen !== "chat") return;
          const last = messages[messages.length - 1];
          if (!last || last.sender !== "assistant" || !last.streaming) messages.push({ sender: "assistant", text: "", streaming: true });
          messages[messages.length - 1].text += token;
          render();
        } });
        const result = await sendOperation;
        if (conversationService.activeConversationId === sendingConversationId && screen === "chat") messages = result.conversation.messages.filter(item => !(item.sender === "system" && item.internal)).map(item => ({ sender: item.sender, text: item.text }));
      } catch (error) {
        const record = await conversationService.getActive();
        if (conversationService.activeConversationId === sendingConversationId && screen === "chat") {
          messages = (record?.messages || []).filter(item => !(item.sender === "system" && item.internal)).map(item => ({ sender: item.sender, text: item.text }));
          conversationError = error?.code === "API_REQUEST_CANCELLED" ? "" : (error.message || "Could not generate a response.");
        }
      } finally { conversationBusy = conversationService.isGenerating; if (screen === "chat") render(); }
      return;
    }
    addMessage("user", message);

    if (roleplayStep === "character") {
      characterName = message;
      roleplayStep = "scenario";
      addMessage("assistant", `I'll become ${characterName}. What scenario should we play?`);
      render();
      return;
    }

    if (roleplayStep === "scenario") {
      scenario = message;
      roleplayStep = "image";
      addMessage("assistant", "Got it. Upload a picture to use as the character's profile image.");
      render();
      return;
    }

    if (roleplayStep === "confirm" && /^(okay|ok|activate|confirm|yes)$/i.test(message)) {
      roleplayStep = "active";
      activeTheme = characterName.toLowerCase().includes("catwoman") ? "catwoman" : "character";
      try {
        const record = await conversationService.createRoleplayConversation({ characterName, scenario });
        messages = [{ sender: "assistant", text: `${characterName} is ready. Start the scene whenever you like.` }];
      } catch (error) {
        roleplayStep = "confirm";
        addMessage("system", error.message || "Could not start roleplay.");
      }
      render();
      return;
    }

    addMessage("system", roleplayStep === "active"
      ? "The AI roleplay engine is not connected yet."
      : "The normal chat AI engine is not connected yet.");
    render();
  }

  async function handleSubmit(event) {
    if (event.target && typeof event.target.matches === "function" && event.target.matches("[data-provider-form]")) {
      event.preventDefault();
      const endpoint = new FormData(event.target).get("endpoint");
      try { await providerManager.setCustomEndpoint(endpoint); providerMessage = "Custom endpoint saved. Credential activation is not yet supported."; }
      catch (error) { providerMessage = error.message || "Could not save provider endpoint."; }
      render();
      return;
    }
    if (event.target && typeof event.target.matches === "function" && event.target.matches("[data-account-form]")) {
      event.preventDefault();
      const input = root.querySelector("#openrouter-key");
      if (!input || !accountActivation) return;
      const key = input.value;
      accountMessage = "Saving key on this device…";
      render();
      try {
        await accountActivation.activate(key);
        accountMessage = "API key saved and verified on this device.";
      } catch (error) {
        accountMessage = error?.message || "Could not activate this API key.";
      }
      render();
      return;
    }
    event.preventDefault();
    const input = root.querySelector("[data-message-input]");
    if (!input) return;

    const value = input.value;
    input.value = "";
    sendMessage(value);
  }

  function handleImage(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      addMessage("system", "Please choose an image file.");
      render();
      return;
    }

    if (profileImage.startsWith("blob:")) URL.revokeObjectURL(profileImage);
    profileImage = URL.createObjectURL(file);
    gallery.push(profileImage);
    roleplayStep = "confirm";
    addMessage("assistant", "Profile picture added. Type OKAY below to continue.");
    render();
  }

  function getModelViewState() {
    const all = modelManager?.list() || [];
    const filtered = modelManager?.search(modelQuery) || [];
    return {
      models: all,
      filteredModels: filtered.slice(0, 30),
      filteredCount: filtered.length,
      selectedId: modelManager?.selectedModelId || "",
      loading: modelLoading,
      error: modelError,
      query: modelQuery
    };
  }

  function renderModelPanel() {
    const panel = root?.querySelector(".model-manager-card");
    if (panel) panel.outerHTML = renderModelManager(getModelViewState());
  }

  async function refreshModels() {
    if (!modelManager || modelLoading) return;
    modelLoading = true;
    modelError = "";
    renderModelPanel();
    try {
      await modelManager.refresh();
    } catch (error) {
      modelError = error?.message || "Could not load models.";
    } finally {
      modelLoading = false;
      renderModelPanel();
    }
  }

  async function selectModel(modelId) {
    if (!modelManager) return;
    try {
      await modelManager.select(modelId);
      modelError = "";
    } catch (error) {
      modelError = error?.message || "Could not save the selected model.";
    }
    renderModelPanel();
  }

  async function refreshConversationList() {
    if (!conversationService || screen !== "currentChats") return;
    const list = await conversationService.listConversations();
    const container = root?.querySelector("[data-conversation-list]");
    const escape = value => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
    if (container) container.innerHTML = list.length ? `<div class="conversation-list">${list.map(item => `<div class="conversation-list-item"><button type="button" data-conversation-id="${escape(item.id)}"><span><strong>${escape(item.title || "Conversation")}</strong><small>${item.messages.length} messages · ${new Date(item.updatedAt).toLocaleString()}</small></span></button><button class="conversation-delete" type="button" data-delete-conversation="${escape(item.id)}" aria-label="Delete conversation">Delete</button></div>`).join("")}</div>` : "<p>No saved conversations yet.</p>";
  }

  function render() {
    if (!root) return;

    root.dataset.theme = activeTheme;

    let page = "";
    if (screen === "home") {
      page = renderHome();
    } else if (screen === "chat") {
      page = renderChat({
        messages,
        characterName,
        profileImage,
        roleplayStep,
        active: roleplayStep === "active",
        busy: conversationBusy, error: conversationError
      });
    } else if (screen === "settings") {
      page = renderSettingsPage();
    } else if (screen === "accountApi") {
      page = renderAccountPage(accountActivation?.status || { active: false, label: "" }, accountMessage);
    } else if (screen === "modelManager") {
      page = renderModelManagerPage(getModelViewState());
    } else if (screen === "providerManager") {
      page = renderProviderManagerPage({ configuration: providerManager?.configuration, message: providerMessage });
    } else {
      page = renderSimplePage(screen);
    }

    root.innerHTML = page + renderNavigation(screen);
    const messageList = root.querySelector(".chat-messages");
    if (messageList) messageList.scrollTop = messageList.scrollHeight;

    if (screen === "currentChats") void refreshConversationList();

    if (profileOpen && roleplayStep === "active") {
      root.insertAdjacentHTML("beforeend", renderCharacterPanel({
        characterName,
        profileImage,
        gallery,
        activeTab: activeProfileTab,
        scenario
      }));
    }
  }

  function handleClick(event) {
    const target = event.target instanceof Element ? event.target : event.target.parentElement;
    if (!target) return;

    const providerOption = target.closest("[data-provider-id]");
    if (providerOption) {
      providerManager?.select(providerOption.dataset.providerId).then(() => { providerMessage = "Provider selection saved."; render(); }).catch((error) => { providerMessage = error.message; render(); });
      return;
    }

    const modelOption = target.closest("[data-model-id]");
    if (modelOption) {
      selectModel(modelOption.dataset.modelId);
      return;
    }

    const action = target.closest("[data-action]");
    if (action) {
      switch (action.dataset.action) {
        case "open-chat":
          void openChat();
          return;
        case "open-profile":
          profileOpen = true;
          render();
          return;
        case "close-profile":
          if (target === action) {
            profileOpen = false;
            render();
          }
          return;
        case "profile-tab":
          activeProfileTab = action.dataset.tab;
          render();
          return;
        case "home":
          navigate("home");
          return;
        case "settings":
          navigate("settings");
          return;
        case "toggle-key-visibility": {
          const keyInput = root.querySelector("#openrouter-key");
          if (keyInput) {
            const visible = keyInput.type === "password";
            keyInput.type = visible ? "text" : "password";
            action.textContent = visible ? "Hide" : "Show";
            action.setAttribute("aria-label", visible ? "Hide API key" : "Show API key");
          }
          return;
        }
        case "refresh-models":
          refreshModels();
          return;
        case "stop-generation":
          conversationService?.stop();
          return;
        case "retry-last":
        case "regenerate-last":
          if (conversationService && !conversationBusy) {
            conversationBusy = true;
            conversationError = "";
            const retryConversationId = conversationService.activeConversationId;
            render();
            const operation = action.dataset.action === "retry-last" ? conversationService.retryLast() : conversationService.regenerateLast();
            operation.catch(error => { conversationError = error.message || "Could not regenerate the response."; })
              .finally(async () => {
                if (conversationService.activeConversationId === retryConversationId && screen === "chat") {
                  const record = await conversationService.getActive();
                  if (record) messages = record.messages.map(item => ({ sender: item.sender, text: item.text }));
                }
                conversationBusy = conversationService.isGenerating;
                if (screen === "chat") render();
              });
          }
          return;
        case "deactivate-key":
          void accountActivation?.deactivate().then(() => { accountMessage = "API key deactivated and removed from this device."; render(); }).catch(error => { accountMessage = error.message || "Could not remove the saved key."; render(); });
          accountMessage = "Removing saved API key…";
          render();
          return;
        default:
          return;
      }
    }

    const conversation = target.closest("[data-conversation-id]");
    if (conversation && conversationService) {
      conversationService.stop();
      conversationService.openConversation(conversation.dataset.conversationId).then(record => {
        messages = record.messages.map(item => ({ sender: item.sender, text: item.text }));
        roleplayStep = ""; screen = "chat"; router.navigate(ROUTES.chat); render();
      }).catch(error => { conversationError = error.message; render(); });
      return;
    }
    const deleteConversation = target.closest("[data-delete-conversation]");
    if (deleteConversation && conversationService) {
      conversationService.deleteConversation(deleteConversation.dataset.deleteConversation).then(() => refreshConversationList());
      return;
    }
    const tab = target.closest("[data-screen]");
    if (tab) navigate(tab.dataset.screen);
  }

  function handleInput(event) {
    if (event.target.matches("[data-character-image]")) handleImage(event);
    if (event.type === "input" && event.target.matches("#model-search")) {
      const input = event.target;
      const position = input.selectionStart;
      modelQuery = input.value;
      renderModelPanel();
      const replacement = root.querySelector("#model-search");
      replacement?.focus();
      if (replacement && position !== null) replacement.setSelectionRange(position, position);
    }
  }

  return {
    id: "ui-system",
    version: "0.3.1",
    init({ router: appRouter, app }) {
      router = appRouter;
      accountActivation = app?.accountActivation || null;
      modelManager = app?.modelManager || null;
      providerManager = app?.providerManager || null;
      conversationService = app?.conversationService || null;
      root = document.querySelector("#app-root");
      if (!root) throw new Error("RoleForge app root was not found.");

      for (const [screenName, path] of Object.entries(ROUTES)) {
        router.register(path, () => {
          screen = screenName;
          render();
          if (screenName === "currentChats") void refreshConversationList();
          if (screenName === "modelManager" && !modelManager?.loaded) refreshModels();
        });
      }

      root.addEventListener("click", handleClick);
      root.addEventListener("submit", handleSubmit);
      root.addEventListener("change", handleInput);
      root.addEventListener("input", handleInput);
    }
  };
}
