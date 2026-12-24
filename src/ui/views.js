export const characters = [
  { id:"maya", name:"Maya Rathod", initials:"MR", code:"SURV-CRF-01", role:"Survivor / Companion", tags:["Main","Human","Survivor"], origin:"Mumbai, India", summary:"A resourceful and resilient survivor who stays with Nixon and Ravi through the outbreak." },
  { id:"ravi", name:"Ravi", initials:"RV", code:"SURV-CRF-02", role:"Survivor", tags:["Support","Human"], origin:"Tamil Nadu, India", summary:"A loyal, practical survivor with a guarded sense of humour." },
  { id:"vihaan", name:"Vihaan Khan", initials:"VK", code:"CE-CRF-01", role:"Protagonist", tags:["Main","Human"], origin:"South India", summary:"An ordinary office worker drawn into a dangerous supernatural world." },
  { id:"leela", name:"Leela Mira", initials:"LM", code:"YASU-CRF-01", role:"Main Character", tags:["Main","Human"], origin:"India", summary:"An athletic, confident character with a distinctive personal style." }
];

const navItems = [
  ["home","⌂","Home"],["characters","◎","Characters"],["sessions","▤","Sessions"],["scenes","◫","Scenes"],["groups","♧","Groups"],["crf","◇","CRF Manager"],["memory","◷","Memory & State"],["models","⌘","Model & API"],["settings","⚙","Settings"]
];

function navMarkup(active, compact=false) {
  return navItems.map(([id,icon,label]) => `<button class="nav-link ${active===id?"active":""}" data-route="${id}"><span aria-hidden="true">${icon}</span><span>${label}</span></button>`).join("");
}

function homeView() {
 return `<div class="hero"><div class="hero-copy"><div class="eyebrow">Your roleplay workspace</div><h2>Welcome back.</h2><p class="muted">Create characters, build scenes and continue your stories.</p><button class="button-primary" data-route="characters">Explore characters&nbsp; →</button></div></div>
 <div class="quick-grid"><button class="quick-card" data-action="normal-chat"><span class="quick-icon">▣</span><strong>New Chat</strong><span class="muted">Normal conversation</span></button><button class="quick-card" data-action="start-roleplay"><span class="quick-icon">◈</span><strong>Start Roleplay</strong><span class="muted">Choose character & scene</span></button><button class="quick-card" data-route="groups"><span class="quick-icon">♧</span><strong>Group Chat</strong><span class="muted">Multiple characters</span></button><button class="quick-card" data-route="scenes"><span class="quick-icon">▤</span><strong>Scenes</strong><span class="muted">Manage story settings</span></button></div>
 <div class="section-head"><h2>Recent conversations</h2><button class="text-button" data-route="sessions">View all</button></div>
 <div class="session-list"><div class="session-row"><div class="avatar">MR</div><div class="session-meta"><strong>Maya Rathod — Survival</strong><span>Roleplay · Sample session</span></div><span class="tag">Demo</span></div><div class="session-row"><div class="avatar">RV</div><div class="session-meta"><strong>Ravi — Safehouse planning</strong><span>Group roleplay · Sample session</span></div><span class="tag">Demo</span></div></div>
 <div class="section-head"><h2>Your characters</h2><button class="text-button" data-route="characters">Browse library</button></div><div class="character-grid">${characters.slice(0,4).map(characterCard).join("")}</div>`;
}

function characterCard(character) {
 return `<button class="character-card" data-character="${character.id}"><div class="avatar">${character.initials}</div><strong>${character.name}</strong><span class="tag">${character.code}</span><p class="muted">${character.role}</p></button>`;
}

function libraryView() {
 return `<div class="eyebrow">Character catalogue</div><h1 class="page-heading">Characters</h1><p class="muted">Browse the demo character catalogue. Character creation and storage arrive in later modules.</p><div class="panel" style="margin:20px 0"><input aria-label="Search characters" placeholder="Search characters…" data-search style="width:100%;background:#0a1725;border:1px solid var(--border);border-radius:12px;padding:13px;color:var(--text)"></div><div class="tabs"><button class="tab active">All</button><button class="tab">Favourites</button><button class="tab">Main</button><button class="tab">Support</button></div><div class="character-grid" data-character-list>${characters.map(characterCard).join("")}</div>`;
}

function profileView(id) {
 const c=characters.find(item=>item.id===id)||characters[0];
 return `<div class="eyebrow">Character profile</div><h1 class="page-heading">Profile</h1><section class="profile-hero"><div class="avatar large">${c.initials}</div><div><h2 style="margin:0 0 5px">${c.name}</h2><div class="muted">${c.code} · ${c.role}</div><div class="tabs">${c.tags.map(tag=>`<span class="tag">${tag}</span>`).join(" ")}</div></div></section><div class="tabs"><button class="tab active">Overview</button><button class="tab">Visual CRF</button><button class="tab">Behaviour CRF</button><button class="tab">Lore CRF</button></div><div class="detail-grid"><section class="panel"><h3>Basic information</h3><div class="detail-line"><span>Name</span><strong>${c.name}</strong></div><div class="detail-line"><span>Role</span><strong>${c.role}</strong></div><div class="detail-line"><span>Origin</span><strong>${c.origin}</strong></div></section><section class="panel"><h3>Character synopsis</h3><p class="muted">${c.summary}</p><span class="tag">Preview data only</span></section></div><p class="muted" style="margin-top:18px">CRF sections are visual previews. Editing, validation and persistence will be implemented in the Character CRF module.</p><button class="button-primary" data-action="start-roleplay" data-character="${c.id}">Start roleplay →</button>`;
}

function simpleView(route) {
 const names={sessions:["Sessions","Your recent and active conversations will appear here when the Conversation Manager is implemented."],scenes:["Scenes","Create and organise scene presets in a later scenario module."],groups:["Groups","Multi-character roleplay groups will be available in a later module."],crf:["CRF Manager","Visual, Behaviour and Lore CRF editing will arrive with the Character CRF Manager."],memory:["Memory & State","Inspect character memories, continuity and state in a later module."],models:["Model & API","Provider activation and model management are planned for upcoming modules."],settings:["Settings","Appearance, privacy and application preferences will be expanded in later modules."]};
 const [title,description]=names[route]||names.sessions;
 return `<div class="eyebrow">RoleForge workspace</div><h1 class="page-heading">${title}</h1><section class="panel" style="margin-top:20px"><h3>${title}</h3><p class="muted">${description}</p><span class="tag">Module placeholder · Not implemented</span></section>`;
}

export function renderPage(route, selectedCharacter) {
 if(route==="home")return homeView();
 if(route==="characters")return libraryView();
 if(route==="profile")return profileView(selectedCharacter);
 return simpleView(route);
}
export { navMarkup };
