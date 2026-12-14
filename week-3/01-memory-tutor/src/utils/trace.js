// Sanitized trace of what the model receives: roles and a short preview of each message.
// Never logs keys, headers or full conversations.
export function traceModelInput(mode, conversationId, messages) {
  if (process.env.TRACE !== "1") return;
  const preview = (s) => (s.length > 70 ? s.slice(0, 70).replace(/\s+/g, " ") + "…" : s.replace(/\s+/g, " "));
  console.log(`\n[trace] mode=${mode} conversation=${conversationId} → model receives ${messages.length} messages`);
  messages.forEach((m, i) => console.log(`  ${String(i).padStart(2)} ${m.role.padEnd(9)} ${m.role === "system" ? "(tutor system prompt)" : preview(m.content)}`));
}
