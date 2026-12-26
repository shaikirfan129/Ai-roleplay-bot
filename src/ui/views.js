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
      <div class="message-content"><div class="message-bubble">${escapeHtml(message.text)}</div>${message.createdAt ? `<time class="message-time" datetime="${escapeHtml(message.createdAt)}">${escapeHtml(new Date(message.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }))}</time>` : ""}${message.interrupted ? '<small class="message-interrupted">Response stopped before completion</small>' : ""}</div>
    </div>
  `;
}

export function renderChat({ messages, characterName, profileImage, roleplayStep, active, busy = false, error = "" }) {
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
        ${roleplayStep === "" && !busy && (messages.some(message => message.sender === "assistant") || (error && messages.some(message => message.sender === "user")) ) ? "<div class=\"chat-message-actions\"><button type=\"button\" data-action=\"retry-last\">Retry last response</button><button type=\"button\" data-action=\"regenerate-last\">Regenerate</button></div>" : ""}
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
      ${error ? `<div class="chat-error" role="alert">${escapeHtml(error)}</div>` : ""}
      ${busy ? '<div class="chat-generating" role="status">Generating response… <button type="button" data-action="stop-generation">Stop</button></div>' : ""}
      <form class="chat-composer" data-chat-form>
        <input data-message-input autocomplete="off" placeholder="Message RoleForge…" aria-label="Message RoleForge" ${busy ? "disabled" : ""}>
        <button type="submit" aria-label="Send message" ${busy ? "disabled" : ""}>↑</button>
      </form>
    </main>
  `;
}


function formatModelPrice(value) {
  if (value === null || value === undefined) return "Not listed";
  return "$" + (value * 1000000).toLocaleString("en-US", { maximumFractionDigits: 4 }) + " / 1M tokens";
}
export function renderModelManager(modelState = {}) {
  const models = Array.isArray(modelState.models) ? modelState.models : [];
  const selected = models.find((model) => model.id === modelState.selectedId);
  let results = "";
  if (modelState.loading && !models.length) results = '<p class="model-feedback" role="status">Loading available chat models…</p>';
  else if (modelState.error && !models.length) results = '<p class="model-feedback" role="alert">' + escapeHtml(modelState.error) + '</p>';
  else if (!models.length) results = '<p class="model-feedback" role="status">Model catalogue has not loaded yet. Refresh to find available free models.</p>';
  else if (!modelState.filteredCount) results = '<p class="model-feedback" role="status">No free models match your search.</p>';
  else results = (modelState.filteredModels || []).map((model) => {
    const active = model.id === modelState.selectedId;
    const context = model.contextLength === null ? "Context not listed" : "Context capacity: " + model.contextLength.toLocaleString("en-US") + " tokens";
    const inputs = model.inputModalities.length ? model.inputModalities.join(", ") : "Not listed";
    const outputs = model.outputModalities.length ? model.outputModalities.join(", ") : "Not listed";
    return '<button type="button" class="model-option ' + (active ? 'is-selected' : '') + '" data-model-id="' + escapeHtml(model.id) + '" aria-pressed="' + active + '">' +
      '<span class="model-option-heading"><strong>' + escapeHtml(model.name) + '</strong><small>' + (active ? 'Selected' : 'Select') + '</small></span>' +
      '<code>' + escapeHtml(model.id) + '</code><span class="model-option-meta">' + escapeHtml(context) + ' · Input: ' + escapeHtml(inputs) + ' · Output: ' + escapeHtml(outputs) + '</span>' +
      '<span class="model-option-meta">Prompt: ' + escapeHtml(formatModelPrice(model.promptPrice)) + ' · Output: ' + escapeHtml(formatModelPrice(model.completionPrice)) + '</span></button>';
  }).join("");
  const selectedText = selected
    ? '<strong>' + escapeHtml(selected.name) + '</strong><code>' + escapeHtml(selected.id) + '</code>'
    : modelState.selectedId ? '<span>Saved model ID is not in the current catalogue: <code>' + escapeHtml(modelState.selectedId) + '</code></span>'
      : '<span>No model selected yet.</span>';
  return '<section class="model-manager-card" aria-labelledby="model-manager-title">' +
    '<div class="model-manager-heading"><div><h2 id="model-manager-title">Model Manager</h2><p>Only OpenRouter models explicitly marked :free are shown. Other models are excluded.</p></div>' +
    '<button type="button" class="model-refresh" data-action="refresh-models" ' + (modelState.loading ? 'disabled' : '') + '>Refresh</button></div>' +
    '<div class="model-selected" aria-live="polite"><span>Preferred model</span>' + selectedText + '</div>' +
    '<label class="model-search-label" for="model-search">Search models</label><input id="model-search" class="model-search" type="search" autocomplete="off" placeholder="Search by model name or ID" value="' + escapeHtml(modelState.query || '') + '">' +
    '<p class="model-count">' + (modelState.loading ? 'Refreshing catalogue…' : (modelState.filteredCount ?? 0) + ' matching chat models') + '</p>' +
    '<div class="model-results" id="model-results" aria-live="polite">' + results + '</div>' +
    '<p class="model-disclaimer">Context capacity is the model's maximum context window, not your account's remaining tokens. Listed input/output prices are catalogue metadata, not account balance. Actual provider availability and final costs can vary. Only models whose IDs end in :free are selectable. A $0 catalogue price alone does not qualify a model as free. Availability and free-tier limits are controlled by OpenRouter.</p>' +
    (modelState.error && models.length ? '<p class="model-feedback" role="alert">' + escapeHtml(modelState.error) + '</p>' : '') + '</section>';
}
export function renderAccountPage(accountStatus = { active: false, label: "" }, accountMessage = "") {
  const status = accountStatus.active ? "Active · " + escapeHtml(accountStatus.label || "OpenRouter key") : "Not connected";
  const controls = accountStatus.active
    ? '<button class="account-primary account-danger" type="button" data-action="deactivate-key">Deactivate key</button>'
    : '<form class="account-key-form" data-account-form><label for="openrouter-key">OpenRouter API key</label><div class="account-key-field"><input id="openrouter-key" name="apiKey" type="password" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="sk-or-v1-…" required><button type="button" data-action="toggle-key-visibility" aria-label="Show API key">Show</button></div><button class="account-primary" type="submit">Validate &amp; activate</button></form>';
  return [
    '<main class="simple-page"><header class="simple-page-header"><span class="brand-mark">R</span><strong>RoleForge</strong></header>',
    '<section class="simple-page-content"><button class="page-back" type="button" data-action="settings">← Settings</button><h1>OpenRouter API</h1><p>Connect and manage your API key.</p>',
    '<section class="account-card" aria-labelledby="account-title"><h2 id="account-title">OpenRouter API</h2>',
    '<p>Connect your own OpenRouter key. It is saved locally in encrypted browser storage and reused for chat.</p>',
    '<p class="account-security-note">Your key is encrypted locally in this browser and reused after reload. It is never sent to GitHub or included in conversation data. This browser storage is not equivalent to Android Keystore.</p>',
    '<div class="account-status ' + (accountStatus.active ? 'is-active' : '') + '" role="status" aria-live="polite"><span class="account-status-dot"></span><span>' + status + '</span></div>',
    controls, '<p class="account-feedback" role="status" aria-live="polite">' + escapeHtml(accountMessage) + '</p>',
    '<a class="account-help-link" href="https://openrouter.ai/keys" target="_blank" rel="noopener noreferrer">Manage OpenRouter keys ↗</a></section></section></main>'
  ].join('');
}
export function renderSettingsPage() {
  return `
    <main class="simple-page">
      <header class="simple-page-header"><span class="brand-mark">R</span><strong>RoleForge</strong></header>
      <section class="simple-page-content">
        <h1>Settings</h1><p>Manage your RoleForge preferences and account here.</p>
        <div class="settings-links">
          <button type="button" class="settings-link-card" data-screen="accountApi">
            <span class="settings-link-icon" aria-hidden="true">⌑</span><span><strong>OpenRouter API</strong><small>Connect and manage your API key.</small></span><span class="settings-chevron" aria-hidden="true">›</span>
          </button>
          <button type="button" class="settings-link-card" data-screen="providerManager"><span class="settings-link-icon" aria-hidden="true">⌘</span><span><strong>Provider Manager</strong><small>Choose and configure your AI provider.</small></span><span class="settings-chevron" aria-hidden="true">›</span></button>
          <button type="button" class="settings-link-card" data-screen="modelManager">
            <span class="settings-link-icon" aria-hidden="true">✧</span><span><strong>Model Manager</strong><small>Browse, search and select AI models.</small></span><span class="settings-chevron" aria-hidden="true">›</span>
          </button>
        </div>
      </section>
    </main>`;
}

export function renderProviderManagerPage(providerState = {}) {
  const current = providerState.configuration || { providerId: "openrouter", customEndpoint: "" };
  const selected = current.providerId || "openrouter";
  return `
    <main class="simple-page">
      <header class="simple-page-header"><span class="brand-mark">R</span><strong>RoleForge</strong></header>
      <section class="simple-page-content">
        <button class="page-back" type="button" data-action="settings">← Settings</button>
        <h1>Provider Manager</h1><p>Choose the provider that RoleForge should use for future AI requests.</p>
        <section class="provider-manager-card" aria-labelledby="provider-manager-title">
          <h2 id="provider-manager-title">Available providers</h2>
          <button type="button" class="provider-option ${selected === "openrouter" ? "is-selected" : ""}" data-provider-id="openrouter" aria-pressed="${selected === "openrouter"}">
            <strong>OpenRouter</strong><span>Supported · uses your existing OpenRouter API activation.</span>
          </button>
          <button type="button" class="provider-option ${selected === "custom-openai-compatible" ? "is-selected" : ""}" data-provider-id="custom-openai-compatible" aria-pressed="${selected === "custom-openai-compatible"}">
            <strong>Custom OpenAI-compatible</strong><span>Endpoint configuration only · custom credential activation is not available yet.</span>
          </button>
          ${selected === "custom-openai-compatible" ? `
            <form class="provider-endpoint-form" data-provider-form>
              <label for="provider-endpoint">Chat completions endpoint</label>
              <input id="provider-endpoint" name="endpoint" type="url" autocomplete="url" placeholder="https://your-provider.example/v1/chat/completions" value="${escapeHtml(current.customEndpoint || "")}" required>
              <p class="provider-disclaimer">Use an HTTPS OpenAI Chat Completions-compatible endpoint. This saves only the URL, never an API key. Custom provider generation is not enabled yet.</p>
              <button class="account-primary" type="submit">Save endpoint</button>
            </form>` : `
            <div class="provider-status" role="status">OpenRouter is selected. Your existing API key activation remains unchanged.</div>`}
          ${providerState.message ? `<p class="provider-feedback" role="status">${escapeHtml(providerState.message)}</p>` : ""}
        </section>
      </section>
    </main>`;
}

export function renderModelManagerPage(modelState = {}) {
  return `
    <main class="simple-page">
      <header class="simple-page-header"><span class="brand-mark">R</span><strong>RoleForge</strong></header>
      <section class="simple-page-content">
        <button class="page-back" type="button" data-action="settings">← Settings</button>
        <h1>Model Manager</h1><p>Browse chat models and choose your preferred model.</p>
        ${renderModelManager(modelState)}
      </section>
    </main>`;
}

export function renderSimplePage(screen) {
  if (screen === "settings") return renderAccountPage();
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
      <section class="simple-page-content"><h1>${title}</h1><p>${description}</p>${screen === "currentChats" ? '<div data-conversation-list aria-live="polite"><p>Loading conversations…</p></div>' : '<span class="page-status">Feature module not connected yet</span>'}</section>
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
