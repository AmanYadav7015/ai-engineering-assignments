// Gemini message content can be a string or an array of parts
// ({ type: "text", text }, function calls, thinking...). Keep only the text.
export function extractFinalText(message) {
  if (!message) return "";
  const { content } = message;

  if (typeof content === "string") return content.trim();

  if (Array.isArray(content)) {
    return content
      .filter((part) => typeof part === "string" || part?.type === "text")
      .map((part) => (typeof part === "string" ? part : part.text ?? ""))
      .join("")
      .trim();
  }

  return "";
}
