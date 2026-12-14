export async function sendPrompt(conversationId, prompt) {
  const res = await fetch("/api/tutor/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ conversationId, prompt }),
  });
  let data = {};
  try {
    data = await res.json();
  } catch {
    /* non-JSON error page */
  }
  if (!res.ok) throw new Error(data.error || `Request failed (HTTP ${res.status})`);
  if (data.conversationId !== conversationId || typeof data.response !== "string") throw new Error("Unexpected response from server");
  return data.response;
}

export async function clearServerHistory(conversationId) {
  const res = await fetch(`/api/tutor/conversations/${encodeURIComponent(conversationId)}`, { method: "DELETE" });
  if (res.status !== 204) throw new Error(`Could not clear server history (HTTP ${res.status})`);
}

async function getJson(path) {
  const res = await fetch(path);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (HTTP ${res.status})`);
  return data;
}

// GET /api/conversations → [{ id, title, updatedAt }]
export const listConversations = () => getJson("/api/conversations");

// GET /api/conversations/:id/messages → [{ role, content }]
export async function getMessages(conversationId) {
  const data = await getJson(`/api/conversations/${encodeURIComponent(conversationId)}/messages`);
  return data.messages;
}
