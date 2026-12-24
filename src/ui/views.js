function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

export function renderHome() {
  return `
    <main class="home-screen">
      <div class="home-brand"><span class="brand-mark">R</span><span>RoleForge</span></div>
      <button class="energy-sphere" data-action="open-chat" aria-label="Open a new chat">
        <span class="sphere-core"></span>
        <span class="sphere-plasma plasma-one"></span>
        <span class="sphere-plasma plasma-two"></span>
        <span class="sphere-plasma plasma-three"></span>
        <span class="sphere-ring sphere-ring-one"></span>
        <span class="sphere-ring sphere-ring-two"></span>
        <span class="sphere-glow"></span>
      </button>
      <div class="home-copy">
        <h1>Who would you like to talk to?</h1>
        <p>Your world. Your characters. Your story.</p>
        <button class="start-chat" data-action="open-chat">Start a new chat <span>↗</span></button>
      </div>
      <p class="home-hint">Tap the sphere to begin</p>
    </main>
  `;
}

export function renderNavigation(activeScreen) {
  const tabs = [
    ["home", "⌂", "Home"],
    ["characters", "◉", "Characters"],
    ["currentChats", "▤", "Current Chats"],
    ["groupChat", "♧", "Group Chat"],
    ["settings", "⚙", "Settings"]
  ];

  return `
    <nav class="bottom-nav" aria-label="Main navigation">
      ${tabs.map(([screen, icon, label]) => `
        <button class="bottom-tab ${activeScreen === screen ? "active" : ""}" data-screen="${screen}" aria-current="${activeScreen === screen ? "page" : "false"}">
          <span class="bottom-icon" aria-hidden="true">${icon}</span>
          <span>${label}</span>
        </button>
      `).join("")}
    </nav>
  `;
}

function renderMessage(message) {
  if (message.sender === "system") return `<div class="chat-system-message">${escapeHtml(message.text)}</div>`;

  return `
    <div class="message-row ${message.sender === "user" ? "user-message" : "assistant-message"}">
      ${message.sender === "assistant" ? '<div class="chat-avatar">R</div>' : ""}
      <div class="message-bubble">${escapeHtml(message.text)}</div>
    </div>
  `;
}

export function renderChat({ messages, characterName, profileImage, roleplayStep, active }) {
  const avatar = profileImage
    ? `<img src="${profileImage}" alt="Character profile">`
    : "<span>R</span>";

  return `
    <main class="chat-screen">
      <header class="chat-header">
        <button class="chat-back" data-action="home" aria-label="Back to home">←</button>
        ${active
          ? `<button class="chat-character" data-action="open-profile">${avatar}<span><strong>${escapeHtml(characterName)}</strong><small>Character active</small></span></button>`
          : '<div class="chat-title"><strong>RoleForge</strong><small>New conversation</small></div>'}
        <span class="connection-dot" aria-label="Chat interface"></span>
      </header>
      <section class="chat-messages" aria-live="polite">
        ${messages.map(renderMessage).join("")}
        ${roleplayStep === "image" ? `
          <label class="image-upload">
            <span>＋</span><strong>Upload character picture</strong>
            <small>Choose an image from your device</small>
            <input type="file" accept="image/*" data-character-image>
          </label>
        ` : ""}
        ${roleplayStep === "confirm" ? `
          <div class="image-confirm">
            <img src="${profileImage}" alt="Selected character profile picture">
            <span>Profile picture selected</span><small>Type OKAY below to continue.</small>
          </div>
        ` : ""}
      </section>
      <form class="chat-composer" data-chat-form>
        <input data-message-input autocomplete="off" placeholder="Message RoleForge…" aria-label="Message RoleForge">
        <button type="submit" aria-label="Send message">↑</button>
      </form>
    </main>
  `;
}

export function renderSimplePage(screen) {
  const pages = {
    characters: ["Characters", "Your character library will appear here."],
    currentChats: ["Current Chats", "Your saved and ongoing conversations will appear here."],
    groupChat: ["Group Chat", "Create and continue conversations with multiple characters here."],
    settings: ["Settings", "Manage your RoleForge preferences and account here."]
  };
  const [title, description] = pages[screen] || ["RoleForge", "Your conversation space."];

  return `
    <main class="simple-page">
      <header class="simple-page-header"><span class="brand-mark">R</span><strong>RoleForge</strong></header>
      <section class="simple-page-content"><h1>${title}</h1><p>${description}</p><span class="page-status">Feature module not connected yet</span></section>
    </main>
  `;
}

export function renderCharacterPanel({ characterName, profileImage, gallery, activeTab, scenario }) {
  const tabs = [["visual", "Visual CRF"], ["behaviour", "Behaviour CRF"], ["lore", "Lore CRF"], ["images", "Images"]];
  let content = "";

  if (activeTab === "visual") {
    content = `<h3>Visual CRF</h3><p>Appearance reference and visual identity for ${escapeHtml(characterName)}.</p><span class="profile-note">Character research connection pending</span>`;
  } else if (activeTab === "behaviour") {
    content = "<h3>Behaviour CRF</h3><p>Personality, speech patterns, habits and behaviour reference.</p><span class=\"profile-note\">Character research connection pending</span>";
  } else if (activeTab === "lore") {
    content = `<h3>Lore CRF</h3><p>Character history, relationships, world details and scenario context.</p><p class="profile-scenario">Current scenario: ${escapeHtml(scenario)}</p><span class="profile-note">Character research connection pending</span>`;
  } else {
    content = gallery.length
      ? `<h3>Character images</h3><div class="image-gallery">${gallery.map((image) => `<img src="${image}" alt="Character image">`).join("")}</div>`
      : "<h3>Character images</h3><p>No character images yet.</p>";
  }

  return `
    <div class="profile-backdrop" data-action="close-profile">
      <aside class="character-panel">
        <header class="profile-header">
          ${profileImage ? `<img src="${profileImage}" alt="Character profile">` : '<div class="profile-placeholder">R</div>'}
          <div><strong>${escapeHtml(characterName)}</strong><small>Character profile</small></div>
          <button data-action="close-profile" aria-label="Close profile">×</button>
        </header>
        <nav class="profile-tabs">${tabs.map(([id, label]) => `<button class="${activeTab === id ? "active" : ""}" data-action="profile-tab" data-tab="${id}">${label}</button>`).join("")}</nav>
        <section class="profile-content">${content}</section>
      </aside>
    </div>
  `;
}
