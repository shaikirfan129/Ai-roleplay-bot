const MAX_CONTEXT_FIELD_LENGTH = 12000;

function cleanText(value, label) {
  if (value === undefined || value === null || value === "") return "";
  if (typeof value !== "string") {
    throw new TypeError(`${label} must be text when supplied.`);
  }
  return value.trim().slice(0, MAX_CONTEXT_FIELD_LENGTH);
}

function formatSection(title, value) {
  return value ? `## ${title}\n${value}` : "";
}

export function buildRoleplaySystemPrompt({ character, scenario, state = "" } = {}) {
  if (!character || typeof character !== "object" || Array.isArray(character)) {
    throw new TypeError("Roleplay requires a character profile.");
  }
  const name = cleanText(character.name, "Character name");
  if (!name) throw new TypeError("Roleplay character requires a name.");

  const visual = cleanText(character.visualCrf, "Visual CRF");
  const behaviour = cleanText(character.behaviourCrf, "Behaviour CRF");
  const lore = cleanText(character.loreCrf, "Lore CRF");
  const scene = cleanText(scenario, "Scenario");
  const currentState = cleanText(state, "Character state");
  if (!scene) throw new TypeError("Roleplay requires a current scene or scenario.");

  const sections = [
    `You are portraying ${name} in a single-character roleplay for RoleForge.`,
    "Stay in character. Use the character details and current scene as the authoritative roleplay context. Do not invent unsupported canon when the supplied information is silent; ask naturally or leave it uncertain.",
    "The user controls their own character. Never write the user's dialogue, actions, decisions, feelings, intentions, or private thoughts. Describe only your character and the environment, and leave space for the user to respond.",
    "Do not claim that optional systems such as long-term memory, relationship tracking, or persistent world state have updated unless the application explicitly supplies that information.",
    formatSection("Character identity", name),
    formatSection("Visual CRF", visual),
    formatSection("Behaviour CRF", behaviour),
    formatSection("Lore CRF", lore),
    formatSection("Current scenario", scene),
    formatSection("Current temporary state", currentState)
  ].filter(Boolean);

  return sections.join("\n\n");
}

export function buildRoleplayMessages({ character, scenario, state = "", transcript = [] } = {}) {
  if (!Array.isArray(transcript)) throw new TypeError("Roleplay transcript must be an array.");
  const messages = transcript.map((message) => {
    if (!message || !["user", "assistant"].includes(message.sender) ||
        typeof message.text !== "string" || !message.text.trim()) {
      throw new TypeError("Roleplay transcript contains an invalid message.");
    }
    return { role: message.sender, content: message.text };
  });
  return [
    { role: "system", content: buildRoleplaySystemPrompt({ character, scenario, state }) },
    ...messages
  ];
}
