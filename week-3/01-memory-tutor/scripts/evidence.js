// Live evidence with real Gemini for all three milestones → evidence/memory-traces.md
// Captures the sanitized [trace] lines that show exactly what the model received.
import "dotenv/config";
import fs from "node:fs";
import { ChatGoogle } from "@langchain/google";
import { createApp } from "../src/app.js";
import { createStore } from "../src/memory/index.js";
import { setModelForTests } from "../src/services/llm.service.js";

process.env.TRACE = "1";
const out = [];
let traceBuffer = [];
const origLog = console.log;
console.log = (...a) => traceBuffer.push(a.join(" ").replace(/^\n/, ""));
const origErr = console.error;
console.error = () => {};

let base;
async function chat(conversationId, prompt) {
  traceBuffer = [];
  const r = await fetch(`${base}/chat`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ conversationId, prompt }) });
  const body = await r.json();
  out.push(`**${conversationId}** → \`${prompt}\`  \n**HTTP ${r.status}**`);
  if (traceBuffer.length) out.push("```text\n" + traceBuffer.join("\n") + "\n```");
  out.push("> " + (body.response ?? body.error).replace(/\n+/g, "\n> ") + "\n");
  return { status: r.status, body };
}
async function del(id) {
  const r = await fetch(`${base}/conversations/${id}`, { method: "DELETE" });
  out.push(`**DELETE /api/tutor/conversations/${id}** → **HTTP ${r.status}**\n`);
}
function start(mode) {
  const store = createStore(mode);
  const server = createApp(store).listen(0);
  base = `http://127.0.0.1:${server.address().port}/api/tutor`;
  return { server, store };
}

out.push(`# Week 3 · 01 — Memory traces (real Gemini)\n\nGenerated ${new Date().toISOString().slice(0, 10)} with \`${process.env.GEMINI_MODEL}\`. Each \`[trace]\` block is the sanitized list of messages the model received for that request (role + first 70 characters; the system prompt is abbreviated). Answers are quoted below each trace. All conversations are synthetic.\n`);

for (const mode of ["stateless", "array"]) {
  out.push(`## Milestone ${mode === "stateless" ? "1 — stateless (system + current prompt only)" : "2 — one shared array (unsafe)"}\n`);
  const { server } = start(mode);
  await chat("chat-A", "My preferred language is JavaScript. Just reply OK.");
  await chat("chat-B", "My preferred language is Python. Just reply OK.");
  await chat("chat-A", "Which programming language do I prefer? Answer in one sentence.");
  server.close();
}

out.push("## Milestone 3 — Map keyed by conversationId (final)\n");
let { server, store } = start("map");
await chat("chat-A", "My preferred language is JavaScript. Just reply OK.");
await chat("chat-B", "My preferred language is Python. Just reply OK.");
await chat("chat-A", "Which programming language do I prefer? Answer in one sentence.");
await chat("chat-B", "Which programming language do I prefer? Answer in one sentence.");
await chat("chat-A", "I am a beginner learning closures. Explain with a small example in my preferred language.");
await chat("chat-A", "Simplify the previous example even more.");
out.push("### Clear chat A, then B is unaffected\n");
await del("chat-A");
await chat("chat-A", "Which programming language do I prefer? Answer in one sentence.");
await chat("chat-B", "Remind me which language I prefer, in one sentence.");
out.push("### Validation\n");
await chat("chat-A", "   ");
await chat("bad id!", "hello");
out.push("### Model failure (deliberately invalid API key) leaves history unchanged\n");
const before = store.getHistory("chat-B").length;
setModelForTests(new ChatGoogle({ model: process.env.GEMINI_MODEL, apiKey: "invalid-key-for-testing" }));
await chat("chat-B", "This request will fail.");
out.push(`> chat-B history length before: **${before}**, after the failed request: **${store.getHistory("chat-B").length}**\n`);
setModelForTests(null);
out.push("### Restart (new process state)\n");
server.close();
({ server } = start("map"));
await chat("chat-B", "Which programming language do I prefer? Answer in one sentence.");
server.close();

console.log = origLog;
console.error = origErr;
fs.writeFileSync(new URL("../evidence/memory-traces.md", import.meta.url), out.join("\n"));
console.log("evidence written");
