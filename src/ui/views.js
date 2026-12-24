function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

export function renderHome() {
  return `
    <main class="home-screen">
      <div class="home-brand">
        <span class="brand-mark">R</span>
        <span>RoleForge</span>
      </div>
      <button class="energy-sphere" data-action="open-chat" aria-label="Open a new chat">
        <span class="sphere-core"></span>
        <span class="sphere-ring sphere-ring-one"></span>
        <span class="sphere-ring sphere-ring-two"></span>
        <span class="sphere-glow"></span>
      </button>
      <div class="home-copy">
        <h1>Who would you like to talk to?</h1>
        <p>Your world. Your characters. Your story.</p>
        <button class="start-chat" data-action="open-chat">Start a conversation <span>↗</span></button>
      </div>
      <p class="home-hint">Tap the sphere to begin</p>
    </main>
  `;
}

function renderMessage(message) {
  if (message.sender === "system") {
    return `<div class="chat-system-message">${escapeHtml(message.text)}</div>`;
  }

  return `
    <div class="message-row ${message.sender === "user" ? "user-message" : "assistant-message"}">
      ${message.sender === "assistant" ? '<div class="chat-avatar">R</div>' : ""}
      <div class="message-bubble">${escapeHtml(message.text)}</div>
    </div>
  `;
}

export function renderChat({ messages, characterName, profileImage, roleplayStep, active }) {
  const title = active ? characterName : "New conversation";
  const avatar = profileImage
    ? `<img src="${profileImage}" alt="Character profile">`
    : '<span>R</span>';

  return `
    <main class="chat-screen">
      <header class="chat-header">
        <button class="chat-back" data-action="home" aria-label="Back to home">←</button>
        ${active
          ? `<button class="chat-character" data-action="open-profile">${avatar}<span><strong>${escapeHtml(title)}</strong><small>Character active</small></span></button>`
          : '<div class="chat-title"><strong>RoleForge</strong><small>Normal chat</small></div>'}
        <span class="connection-dot" aria-label="Chat interface"></span>
      </header>

      <section class="chat-messages" aria-live="polite">
        ${messages.map(renderMessage).join("")}
        ${roleplayStep === "image" ? `
          <label class="image-upload">
            <span>＋</span>
            <strong>Upload character picture</strong>
            <small>Choose an image from your device</small>
            <input type="file" accept="image/*" data-character-image>
          </label>
        ` : ""}
        ${roleplayStep === "confirm" ? `
          <div class="image-confirm">
            <img src="${profileImage}" alt="Selected character profile picture">
            <span>Profile picture selected</span>
            <small>Type OKAY below to continue.</small>
          </div>
        ` : ""}
      </section>

      <form class="chat-composer" data-chat-form>
        <input data-message-input autocomplete="off" placeholder="Message RoleForge…" aria-label="Message RoleForge">
        <button type="submit" aria-label="Send message">↑</button>
      </form>
      <p class="chat-footnote">${active ? "Character profile preview" : "RoleForge · Your conversation space"}</p>
    </main>
  `;
}

export function renderCharacterPanel({ characterName, profileImage, gallery, activeTab, scenario }) {
  const tabs = [
    ["visual", "Visual CRF"],
    ["behaviour", "Behaviour CRF"],
    ["lore", "Lore CRF"],
    ["images", "Images"]
  ];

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
        <nav class="profile-tabs">
          ${tabs.map(([id, label]) => `<button class="${activeTab === id ? "active" : ""}" data-action="profile-tab" data-tab="${id}">${label}</button>`).join("")}
        </nav>
        <section class="profile-content">${content}</section>
      </aside>
    </div>
  `;
}
