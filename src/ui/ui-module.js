import { renderHome, renderChat, renderCharacterPanel, renderNavigation, renderSimplePage, renderAccountPage } from "./views.js";

const ROUTES = {
  home: "/",
  chat: "/chat",
  characters: "/characters",
  currentChats: "/current-chats",
  groupChat: "/group-chat",
  settings: "/settings"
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

  function addMessage(sender, text) {
    messages.push({ sender, text });
  }

  function navigate(screenName) {
    screen = screenName;
    profileOpen = false;
    router.navigate(ROUTES[screenName] || ROUTES.home);
  }

  function openChat() {
    if (screen !== "chat") {
      messages = [];
      roleplayStep = "";
      characterName = "";
      scenario = "";
      profileImage = "";
      gallery = [];
      activeTheme = "default";
    }

    screen = "chat";
    if (messages.length === 0) {
      addMessage("assistant", "Hi. I'm RoleForge. What would you like to talk about?");
    }
    router.navigate(ROUTES.chat);
  }

  function sendMessage(text) {
    const message = text.trim();
    if (!message) return;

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
      addMessage("assistant", `${characterName} is ready. The roleplay profile preview is active for your scenario: ${scenario}`);
      addMessage("system", "Visual, Behaviour and Lore CRF sections are placeholders until the Character Research and CRF modules are connected.");
      render();
      return;
    }

    if (/^roleplay$/i.test(message) && roleplayStep !== "active") {
      roleplayStep = "character";
      addMessage("assistant", "Which character should I become?");
      render();
      return;
    }

    addMessage("system", roleplayStep === "active"
      ? "The AI roleplay engine is not connected yet."
      : "The normal chat AI engine is not connected yet.");
    render();
  }

  async function handleSubmit(event) {
    if (event.target && typeof event.target.matches === "function" && event.target.matches("[data-account-form]")) {
      event.preventDefault();
      const input = root.querySelector("#openrouter-key");
      if (!input || !accountActivation) return;
      const key = input.value;
      accountMessage = "Validating with OpenRouter…";
      render();
      try {
        await accountActivation.activate(key);
        accountMessage = "API key validated and activated for this session.";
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
        active: roleplayStep === "active"
      });
    } else if (screen === "settings") {
      page = renderAccountPage(accountActivation?.status || { active: false, label: "" }, accountMessage);
    } else {
      page = renderSimplePage(screen);
    }

    root.innerHTML = page + renderNavigation(screen);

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

    const action = target.closest("[data-action]");
    if (action) {
      switch (action.dataset.action) {
        case "open-chat":
          openChat();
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
        case "deactivate-key":
          accountActivation?.deactivate();
          accountMessage = "API key deactivated and cleared from this session.";
          render();
          return;
        default:
          return;
      }
    }

    const tab = target.closest("[data-screen]");
    if (tab) navigate(tab.dataset.screen);
  }

  function handleInput(event) {
    if (event.target.matches("[data-character-image]")) handleImage(event);
  }

  return {
    id: "ui-system",
    version: "0.3.1",
    init({ router: appRouter, app }) {
      router = appRouter;
      accountActivation = app?.accountActivation || null;
      root = document.querySelector("#app-root");
      if (!root) throw new Error("RoleForge app root was not found.");

      for (const [screenName, path] of Object.entries(ROUTES)) {
        router.register(path, () => {
          screen = screenName;
          render();
        });
      }

      root.addEventListener("click", handleClick);
      root.addEventListener("submit", handleSubmit);
      root.addEventListener("change", handleInput);
    }
  };
}
