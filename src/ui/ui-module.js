import { renderHome, renderChat, renderCharacterPanel } from "./views.js";

const HOME_PATH = "/";
const CHAT_PATH = "/chat";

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

  function addMessage(sender, text, extra = {}) {
    messages.push({ sender, text, ...extra });
  }

  function openChat() {
    screen = "chat";
    if (messages.length === 0) {
      addMessage("assistant", "Hi. I'm RoleForge. What would you like to talk about?");
    }
    router.navigate(CHAT_PATH);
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
      addMessage("system", "Visual, Behaviour and Lore CRF sections are shown as placeholders until the Character Research and CRF modules are connected.");
      render();
      return;
    }

    if (/^roleplay$/i.test(message) && roleplayStep !== "active") {
      roleplayStep = "character";
      addMessage("assistant", "Which character should I become?");
      render();
      return;
    }

    if (roleplayStep === "active") {
      addMessage("system", "Your message is ready. The AI conversation engine is not connected yet.");
    } else {
      addMessage("system", "Your message is ready. Connect the Normal Chat Engine to receive an AI reply.");
    }

    render();
  }

  function handleSubmit(event) {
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
    addMessage("assistant", "Profile picture added. Check the image, then type OKAY to activate the character.");
    render();
  }

  function render() {
    if (!root) return;

    root.dataset.theme = activeTheme;
    root.innerHTML = screen === "home"
      ? renderHome()
      : renderChat({
          messages,
          characterName,
          profileImage,
          roleplayStep,
          active: roleplayStep === "active"
        });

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
    if (!action) return;

    switch (action.dataset.action) {
      case "open-chat":
        openChat();
        break;
      case "home":
        screen = "home";
        profileOpen = false;
        router.navigate(HOME_PATH);
        break;
      case "open-profile":
        profileOpen = true;
        render();
        break;
      case "close-profile":
        profileOpen = false;
        render();
        break;
      case "profile-tab":
        activeProfileTab = action.dataset.tab;
        render();
        break;
      case "back":
        screen = "home";
        router.navigate(HOME_PATH);
        break;
      default:
        break;
    }
  }

  function handleInput(event) {
    if (event.target.matches("[data-character-image]")) {
      handleImage(event);
    }
  }

  return {
    id: "ui-system",
    version: "0.3.0",
    init({ router: appRouter }) {
      router = appRouter;
      root = document.querySelector("#app-root");

      if (!root) throw new Error("RoleForge app root was not found.");

      router.register(HOME_PATH, () => {
        screen = "home";
        render();
      });
      router.register(CHAT_PATH, () => {
        screen = "chat";
        render();
      });

      root.addEventListener("click", handleClick);
      root.addEventListener("submit", handleSubmit);
      root.addEventListener("change", handleInput);
    }
  };
}
