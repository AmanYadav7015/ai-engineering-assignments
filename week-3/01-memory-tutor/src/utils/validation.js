export const CONVERSATION_ID = /^[A-Za-z0-9_-]{1,100}$/;
export const MAX_PROMPT = 4000;

export function validateConversationId(id) {
  return typeof id === "string" && CONVERSATION_ID.test(id)
    ? null
    : "conversationId must be 1–100 letters, digits, hyphens or underscores";
}

export function validatePrompt(prompt) {
  if (typeof prompt !== "string" || !prompt.trim()) return "prompt must be a non-empty string";
  if (prompt.length > MAX_PROMPT) return `prompt must be at most ${MAX_PROMPT} characters`;
  return null;
}
