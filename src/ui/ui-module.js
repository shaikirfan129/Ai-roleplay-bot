import "./styles.css";
import { navMarkup, renderPage } from "./views.js";

const routeTitles={home:"Home",characters:"Characters",profile:"Character Profile",sessions:"Sessions",scenes:"Scenes",groups:"Groups",crf:"CRF Manager",memory:"Memory & State",models:"Model & API",settings:"Account & Settings"};
const routePaths={home:"/",characters:"/characters",sessions:"/sessions",scenes:"/scenes",groups:"/groups",crf:"/crf",memory:"/memory",models:"/models",settings:"/settings"};

export function createUiModule(){
 let router=null, root=null, currentRoute="home", selectedCharacter="maya", drawerOpen=false;
 function pathToRoute(path){if(path==="/")return"home";if(path.startsWith("/profile/"))return"profile";return Object.keys(routePaths).find(key=>routePaths[key]===path)||"home";}
 function go(route){const path=route==="profile"?`/profile/${selectedCharacter}`:routePaths[route]||"/";router.navigate(path);}
 function render(){
  if(!root)return;
  const active=currentRoute==="profile"?"characters":currentRoute;
  root.innerHTML=`<div class="app-shell"><aside class="sidebar"><div class="brand"><span class="brand-mark">R</span>RoleForge</div><nav class="nav-list" aria-label="Main navigation">${navMarkup(active)}</nav><div class="sidebar-foot">ROLEFORGE · UI SYSTEM<br>Design preview · Module 01</div></aside><div class="main-area"><header class="topbar"><div class="topbar-left"><button class="icon-button mobile-menu drawer-trigger" data-action="drawer" aria-label="Open navigation">☰</button><div class="brand"><span class="brand-mark">R</span><span>RoleForge</span></div></div><div class="topbar-actions"><span class="muted">Tech Utility Workspace</span><button class="icon-button" aria-label="Notifications">♧</button></div></header><main class="page-content"><div class="eyebrow">AI CHAT & ROLEPLAY PLATFORM</div><h1 class="page-heading">${routeTitles[currentRoute]||"Home"}</h1><p class="muted" style="margin:0 0 22px">A workspace for characters, conversations and worlds.</p><div id="page-view">${renderPage(currentRoute,selectedCharacter)}</div></main></div></div><nav class="bottom-nav" aria-label="Mobile navigation"><button class="${active==="home"?"active":""}" data-route="home"><span>⌂</span>Home</button><button class="${active==="characters"?"active":""}" data-route="characters"><span>◎</span>Characters</button><button class="create" data-action="create" aria-label="Create">＋</button><button class="${active==="sessions"?"active":""}" data-route="sessions"><span>▤</span>Sessions</button><button class="${active==="settings"?"active":""}" data-route="settings"><span>◉</span>Account</button></nav><div class="drawer-backdrop ${drawerOpen?"open":""}" data-action="close-drawer"><aside class="drawer"><div class="brand"><span class="brand-mark">R</span>RoleForge</div><nav class="nav-list" aria-label="More navigation">${navMarkup(active)}</nav></aside></div>`;
 }
 function onClick(event){
  const routeButton=event.target.closest("[data-route]");
  if(routeButton){drawerOpen=false;go(routeButton.dataset.route);return;}
  const characterButton=event.target.closest("[data-character]");
  if(characterButton){selectedCharacter=characterButton.dataset.character;go("profile");return;}
  const actionButton=event.target.closest("[data-action]");
  if(!actionButton)return;
  const action=actionButton.dataset.action;
  if(action==="drawer"){drawerOpen=true;render();}
  if(action==="close-drawer"&&event.target===actionButton){drawerOpen=false;render();}
  if(action==="create"){drawerOpen=true;render();}
  if(action==="start-roleplay"||action==="normal-chat"){go("sessions");}
 }
 function onInput(event){
  if(!event.target.matches("[data-search]"))return;
  const query=event.target.value.toLowerCase();
  root.querySelectorAll("[data-character-list] .character-card").forEach(card=>{card.hidden=!card.textContent.toLowerCase().includes(query);});
 }
 return {id:"ui-system",version:"0.1.0",init({router:appRouter}){
  router=appRouter;root=document.querySelector("#app-root");if(!root)throw new Error("RoleForge app root was not found.");
  for(const [route,path] of Object.entries(routePaths))router.register(path,()=>{currentRoute=route;drawerOpen=false;render();});
  router.register("/profile/:id",()=>{currentRoute="profile";render();});
  root.addEventListener("click",onClick);root.addEventListener("input",onInput);
 }};
}
