export const STORAGE_SCHEMA_VERSION = 1;

function requireId(record, label) {
  if (!record || typeof record !== "object" || Array.isArray(record)) {
    throw new TypeError(`${label} must be an object.`);
  }
  if (typeof record.id !== "string" || record.id.trim() === "") {
    throw new TypeError(`${label} requires a non-empty string id.`);
  }
}

export function validateCharacter(record) {
  requireId(record, "Character");
  if (typeof record.name !== "string" || record.name.trim() === "") {
    throw new TypeError("Character requires a non-empty name.");
  }
  return {
    ...record,
    name: record.name.trim(),
    schemaVersion: STORAGE_SCHEMA_VERSION
  };
}

export function validateConversation(record) {
  requireId(record, "Conversation");
  if (!Array.isArray(record.messages)) {
    throw new TypeError("Conversation messages must be an array.");
  }
  return {
    ...record,
    messages: record.messages.map((message) => {
      if (!message || typeof message !== "object" ||
          !["user", "assistant", "system"].includes(message.sender) ||
          typeof message.text !== "string") {
        throw new TypeError("Each message requires a valid sender and text.");
      }
      return { ...message, sender: message.sender, text: message.text };
    }),
    schemaVersion: STORAGE_SCHEMA_VERSION
  };
}

export function validateSettingKey(key) {
  if (typeof key !== "string" || key.trim() === "") {
    throw new TypeError("Setting key must be a non-empty string.");
  }
  return key.trim();
}
