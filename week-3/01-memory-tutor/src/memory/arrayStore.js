// Milestone 2 — ONE module-level array shared by every request.
// Intentionally unsafe: the conversationId is ignored, so chat B sees chat A's messages.
// Kept only to demonstrate why history must be partitioned.
export function createArrayStore() {
  const messages = []; // shared by everyone
  return {
    mode: "array",
    getHistory() {
      return [...messages];
    },
    appendTurn(_conversationId, userText, assistantText) {
      messages.push({ role: "user", content: userText }, { role: "assistant", content: assistantText });
    },
    clear() {
      messages.length = 0; // can't clear one chat: it wipes everyone's history
    },
  };
}
