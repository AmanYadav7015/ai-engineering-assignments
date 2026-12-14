// Live evidence: real Gemini + local MongoDB → ../evidence/api-tests.md
// "Restart" = close the HTTP server, disconnect, reconnect and build a NEW app + store (no RAM carried over).
// "Database unavailable" = `docker stop` on the MongoDB container (set MONGO_CONTAINER to enable).
import "dotenv/config";
import fs from "node:fs";
import { execSync } from "node:child_process";
import mongoose from "mongoose";
import { ChatGoogle } from "@langchain/google";
import { connectDB } from "../src/config/db.js";
import { createApp } from "../src/app.js";
import { createMongoStore } from "../src/memory/mongoStore.js";
import { setModelForTests } from "../src/services/llm.service.js";
import Conversation from "../src/models/Conversation.js";
import Message from "../src/models/Message.js";

process.env.TRACE = "1";
const out = [];
let trace = [];
const origLog = console.log;
console.log = (...a) => trace.push(a.join(" ").replace(/^\n/, ""));
console.error = () => {};
let server, base;
const A = "a1f3c9e2-7b6d-4e21-9c55-0d8e4b7a1111";
const B = "b2e4d0f3-8c7e-4f32-8d66-1e9f5c8b2222";

function start() {
  server = createApp(createMongoStore()).listen(0);
  base = `http://127.0.0.1:${server.address().port}/api`;
}
async function counts(label) {
  out.push(`> MongoDB ${label}: conversations **${await Conversation.countDocuments()}**, messages **${await Message.countDocuments()}** (A: ${await Message.countDocuments({ conversationId: A })}, B: ${await Message.countDocuments({ conversationId: B })})\n`);
}
async function chat(id, prompt) {
  trace = [];
  const r = await fetch(`${base}/tutor/chat`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ conversationId: id, prompt }) });
  const body = await r.json();
  out.push(`**POST /api/tutor/chat** \`${id.slice(0, 8)}…\` → \`${prompt}\`  \n**HTTP ${r.status}**`);
  const t = trace.filter((l) => l.startsWith("[trace]") || l.startsWith("  "));
  if (t.length) out.push("```text\n" + t.join("\n") + "\n```");
  out.push("> " + (body.response ?? body.error).replace(/\n+/g, "\n> ") + "\n");
}
async function get(path) {
  const r = await fetch(base + path);
  const body = await r.json();
  out.push(`**GET /api${path}** → **HTTP ${r.status}**\n\`\`\`json\n${JSON.stringify(body, null, 2)}\n\`\`\`\n`);
}

await connectDB();
await Promise.all([Conversation.deleteMany({}), Message.deleteMany({})]);
start();
out.push(`# Week 3 · 03 — API and database evidence (real Gemini)\n\nGenerated ${new Date().toISOString().slice(0, 10)} with \`${process.env.GEMINI_MODEL}\` and a local MongoDB 7 container. Conversation A = \`${A}\`, B = \`${B}\` (synthetic). \`[trace]\` blocks show the messages loaded from MongoDB and sent to the model.\n`);
out.push("## 1. Fresh ID, first successful turn\n");
await chat(A, "My preferred language is JavaScript. Just reply OK.");
await counts("after the first turn");
out.push("## 2. Second turn, same ID\n");
await chat(A, "I am a beginner learning closures. Explain with a tiny example in my preferred language.");
await counts("after the second turn");
out.push("## 3. Restart, then reuse the ID\n");
server.close();
await mongoose.disconnect();
await connectDB();
start();
out.push("_Server closed, MongoDB disconnected, then reconnected with a brand-new app and store._\n");
await chat(A, "Simplify the previous example and remind me which language I prefer.");
await counts("after the restart turn");
out.push("## 4. Different ID is isolated\n");
await chat(B, "Which programming language do I prefer? Answer in one sentence.");
out.push("## 5. List conversations (latest activity first)\n");
await get("/conversations");
out.push("## 6. Read an existing and an unknown conversation\n");
await get(`/conversations/${B}/messages`);
await get("/conversations/does-not-exist/messages");
out.push("## 7. Validation\n");
await chat(A, "   ");
out.push("## 8. Provider failure (invalid API key) writes nothing\n");
await counts("before");
setModelForTests(new ChatGoogle({ model: process.env.GEMINI_MODEL, apiKey: "invalid-key-for-testing" }));
await chat(B, "This request will fail at the provider.");
await counts("after");
setModelForTests(null);
const container = process.env.MONGO_CONTAINER;
if (container) {
  out.push(`## 9. Database unavailable (\`docker stop ${container}\`)\n`);
  execSync(`docker stop ${container}`, { stdio: "ignore" });
  await chat(B, "Is anyone there?");
  await get("/conversations");
  execSync(`docker start ${container}`, { stdio: "ignore" });
  for (let i = 0; i < 40; i++) {
    try {
      await Conversation.estimatedDocumentCount();
      break;
    } catch {
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  await counts("after `docker start` (nothing was written during the outage)");
}
out.push("## 10. Synthetic records in MongoDB\n");
const convs = await Conversation.find().lean();
const msgs = await Message.find({ conversationId: B }).sort({ createdAt: 1, _id: 1 }).lean();
out.push("`conversations`\n```json\n" + JSON.stringify(convs, null, 2) + "\n```\n");
out.push(`\`messages\` for B (A has ${await Message.countDocuments({ conversationId: A })} more, omitted)\n` + "```json\n" + JSON.stringify(msgs, null, 2) + "\n```\n");
out.push("Indexes on `messages`: `" + JSON.stringify((await Message.collection.indexes()).map((i) => i.key)) + "`\n");
server.close();
await mongoose.disconnect();
console.log = origLog;
fs.writeFileSync(new URL("../../evidence/api-tests.md", import.meta.url), out.join("\n"));
console.log("evidence written");
