export const MAX_PROMPT_LENGTH = 1000;

// Returns an error message string, or null if the body is valid.
export function validateChatBody(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return "Request body must be a JSON object";
  }
  const { prompt } = body;
  if (prompt === undefined) return "prompt is required";
  if (typeof prompt !== "string") return "prompt must be a string";
  if (!prompt.trim()) return "prompt must not be empty";
  if (prompt.length > MAX_PROMPT_LENGTH) {
    return `prompt must be at most ${MAX_PROMPT_LENGTH} characters`;
  }
  return null;
}
