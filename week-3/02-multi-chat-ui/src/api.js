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
