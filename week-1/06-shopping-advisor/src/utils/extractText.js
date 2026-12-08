// Pull the plain text out of the agent's FINAL AI message.
// Message content can be a string or an array of parts ({ type: "text", text } ...);
// tool calls, tool results and thinking parts are ignored.
export function extractFinalText(messages = []) {
  const last = [...messages].reverse().find((m) => {
    const type = typeof m?._getType === "function" ? m._getType() : m?.type;
    return type === "ai";
  });
  if (!last || last.tool_calls?.length) return "";

  const { content } = last;
  if (typeof content === "string") return content.trim();
  if (Array.isArray(content)) {
    return content
      .filter((part) => typeof part === "string" || (part?.type === "text" && typeof part.text === "string"))
      .map((part) => (typeof part === "string" ? part : part.text))
      .join("")
      .trim();
  }
  return "";
}
