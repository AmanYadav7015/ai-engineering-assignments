// Milestone 3 (final) — a Map keyed by conversationId: each conversation has its own array.
//   get(id)    → that conversation's messages (undefined for an unseen ID → treat as empty)
//   set(id, …) → create the array on the first successful turn
//   has(id)    → used by clear() to report whether anything existed
//   delete(id) → clear one conversation without touching the others
export function createMapStore() {
  const conversations = new Map();
  return {
    mode: "map",
    getHistory(conversationId) {
      // Return a copy so callers can't mutate stored history by accident.
      return [...(conversations.get(conversationId) ?? [])];
    },
    appendTurn(conversationId, userText, assistantText) {
      if (!conversations.has(conversationId)) conversations.set(conversationId, []);
      conversations.get(conversationId).push({ role: "user", content: userText }, { role: "assistant", content: assistantText });
    },
    clear(conversationId) {
      return conversations.delete(conversationId);
    },
    size() {
      return conversations.size;
    },
  };
}
