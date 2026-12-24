import { startApp } from "./core/app.js";

const root = document.querySelector("#app-root");

function showStartupError(error) {
  if (!root) return;
  root.replaceChildren();

  const heading = document.createElement("h1");
  heading.textContent = "RoleForge couldn't start";

  const message = document.createElement("p");
  message.textContent = "The app encountered a startup problem. Refresh the page and try again.";

  const details = document.createElement("pre");
  details.textContent = error instanceof Error ? error.message : String(error);

  root.append(heading, message, details);
}

try {
  await startApp();
  if (root) {
    root.replaceChildren();
    const status = document.createElement("p");
    status.textContent = "RoleForge core is ready. The interface will arrive in Module 01.";
    root.append(status);
  }
} catch (error) {
  showStartupError(error);
}