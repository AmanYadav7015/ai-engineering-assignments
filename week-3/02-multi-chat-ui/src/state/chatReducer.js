// All chat state in one pure reducer (easy to unit test, immutable updates only).
//
// state = {
//   chats:    { [id]: { id, title, messages: [{ role: "user"|"assistant", content, status? }] } },
//   order:    [id, ...]            newest chat first
//   activeId: id                   the chat on screen
//   pendingId: id | null           chat that is waiting for a reply
//   errors:   { [id]: string }
// }

export function makeChat(id) {
  return { id, title: "New chat", messages: [] };
}

export function initState(id = crypto.randomUUID()) {
  return { chats: { [id]: makeChat(id) }, order: [id], activeId: id, pendingId: null, errors: {} };
}

const titleFrom = (text) => (text.length > 40 ? text.slice(0, 40).trimEnd() + "…" : text);

function updateChat(state, id, fn) {
  const chat = state.chats[id];
  if (!chat) return state;
  return { ...state, chats: { ...state.chats, [id]: fn(chat) } };
}

export function chatReducer(state, action) {
  switch (action.type) {
    case "new": {
      if (state.pendingId) return state; // blocked while a request is in flight
      return { ...state, chats: { ...state.chats, [action.id]: makeChat(action.id) }, order: [action.id, ...state.order], activeId: action.id };
    }
    case "select": {
      if (state.pendingId || !state.chats[action.id]) return state;
      return { ...state, activeId: action.id };
    }
    case "sendStart": {
      // action.chatId is captured by the caller BEFORE awaiting the network.
      const next = updateChat(state, action.chatId, (c) => ({
        ...c,
        title: c.messages.length ? c.title : titleFrom(action.text),
        messages: [...c.messages, { role: "user", content: action.text, status: "pending" }],
      }));
      const { [action.chatId]: _cleared, ...errors } = state.errors;
      return { ...next, pendingId: action.chatId, errors };
    }
    case "sendSuccess": {
      const next = updateChat(state, action.chatId, (c) => ({
        ...c,
        messages: [...c.messages.map((m) => (m.status === "pending" ? { ...m, status: "sent" } : m)), { role: "assistant", content: action.response }],
      }));
      return { ...next, pendingId: null };
    }
    case "sendFailure": {
      // No assistant message is invented: the user message is marked failed instead.
      const next = updateChat(state, action.chatId, (c) => ({
        ...c,
        messages: c.messages.map((m) => (m.status === "pending" ? { ...m, status: "failed" } : m)),
      }));
      return { ...next, pendingId: null, errors: { ...state.errors, [action.chatId]: action.error } };
    }
    case "clear": {
      if (state.pendingId) return state;
      const next = updateChat(state, action.chatId, (c) => ({ ...c, title: "New chat", messages: [] }));
      const { [action.chatId]: _cleared, ...errors } = state.errors;
      return { ...next, errors };
    }
    default:
      return state;
  }
}
