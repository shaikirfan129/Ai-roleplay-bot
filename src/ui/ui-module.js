import { characters, navMarkup, renderPage } from "./views.js";

const routeTitles = {
  home: "Home",
  characters: "Characters",
  profile: "Character Profile",
  sessions: "Sessions",
  scenes: "Scenes",
  groups: "Groups",
  crf: "CRF Manager",
  memory: "Memory & State",
  models: "Model & API",
  settings: "Account & Settings"
};

const routePaths = {
  home: "/",
  characters: "/characters",
  sessions: "/sessions",
  scenes: "/scenes",
  groups: "/groups",
  crf: "/crf",
  memory: "/memory",
  models: "/models",
  settings: "/settings",
  profile: "/profile"
};

export function createUiModule() {
  let router;
  let root;
  let currentRoute = "home";
  let selectedCharacter = "maya";
  let drawerOpen = false;

  function go(route) {
    router.navigate(routePaths[route] || "/");
  }

  function render() {
    if (!root) return;

    const activeRoute = currentRoute === "profile" ? "characters" : currentRoute;

    root.innerHTML = `
      <div class="app-shell">
        <aside class="sidebar">
          <div class="brand"><span class="brand-mark">R</span>RoleForge</div>
          <nav class="nav-list" aria-label="Main navigation">
            ${navMarkup(activeRoute)}
          </nav>
          <div class="sidebar-foot">ROLEFORGE · UI SYSTEM<br>Design preview · Module 01</div>
        </aside>

        <div class="main-area">
          <header class="topbar">
            <div class="topbar-left">
              <button class="icon-button mobile-menu" data-action="drawer" aria-label="Open navigation">☰</button>
              <div class="brand"><span class="brand-mark">R</span><span>RoleForge</span></div>
            </div>
            <div class="topbar-actions">
              <span class="muted">Tech Utility Workspace</span>
            </div>
          </header>

          <main class="page-content">
            <div class="eyebrow">AI CHAT & ROLEPLAY PLATFORM</div>
            <h1 class="page-heading">${routeTitles[currentRoute] || "Home"}</h1>
            <p class="muted page-description">A workspace for characters, conversations and worlds.</p>
            <div id="page-view">${renderPage(currentRoute, selectedCharacter)}</div>
          </main>
        </div>
      </div>

      <nav class="bottom-nav" aria-label="Mobile navigation">
        <button class="${activeRoute === "home" ? "active" : ""}" data-route="home"><span>⌂</span>Home</button>
        <button class="${activeRoute === "characters" ? "active" : ""}" data-route="characters"><span>◎</span>Characters</button>
        <button class="create" data-action="create" aria-label="More tools">＋</button>
        <button class="${activeRoute === "sessions" ? "active" : ""}" data-route="sessions"><span>▤</span>Sessions</button>
        <button class="${activeRoute === "settings" ? "active" : ""}" data-route="settings"><span>◉</span>Account</button>
      </nav>

      <div class="drawer-backdrop ${drawerOpen ? "open" : ""}" data-action="close-drawer">
        <aside class="drawer">
          <div class="brand"><span class="brand-mark">R</span>RoleForge</div>
          <nav class="nav-list" aria-label="More navigation">${navMarkup(activeRoute)}</nav>
        </aside>
      </div>
    `;
  }

  function onClick(event) {
    const target = event.target instanceof Element ? event.target : event.target.parentElement;
    if (!target) return;

    const actionButton = target.closest("[data-action]");
    if (actionButton) {
      const action = actionButton.dataset.action;

      if (action === "close-drawer") {
        if (target === actionButton) {
          drawerOpen = false;
          render();
          return;
        }
      } else if (action === "start-roleplay") {
        const characterId = actionButton.dataset.character;
        if (characters.some((character) => character.id === characterId)) {
          selectedCharacter = characterId;
        }
        drawerOpen = false;
        go("sessions");
        return;
      } else if (action === "normal-chat") {
        drawerOpen = false;
        go("sessions");
        return;
      } else if (action === "drawer" || action === "create") {
        drawerOpen = true;
        render();
        return;
      } else {
        return;
      }
    }

    const routeButton = target.closest("[data-route]");
    if (routeButton) {
      drawerOpen = false;
      go(routeButton.dataset.route);
      return;
    }

    const characterButton = target.closest("[data-character]");
    if (characterButton) {
      selectedCharacter = characterButton.dataset.character;
      go("profile");
    }
  }

  function onInput(event) {
    if (!event.target.matches("[data-search]")) return;

    const query = event.target.value.trim().toLowerCase();
    root.querySelectorAll("[data-character-list] .character-card").forEach((card) => {
      card.hidden = !card.textContent.toLowerCase().includes(query);
    });
  }

  return {
    id: "ui-system",
    version: "0.2.2",
    init({ router: appRouter }) {
      router = appRouter;
      root = document.querySelector("#app-root");

      if (!root) {
        throw new Error("RoleForge app root was not found.");
      }

      for (const [route, path] of Object.entries(routePaths)) {
        router.register(path, () => {
          currentRoute = route;
          drawerOpen = false;
          render();
        });
      }

      root.addEventListener("click", onClick);
      root.addEventListener("input", onInput);
    }
  };
}
