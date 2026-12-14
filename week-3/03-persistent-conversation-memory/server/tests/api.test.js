// Real MongoDB (test database) + fake model that records its input.
import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { connectDB } from "../src/config/db.js";
import { createApp } from "../src/app.js";
import { createMongoStore } from "../src/memory/mongoStore.js";
import { setModelForTests } from "../src/services/llm.service.js";
import Conversation from "../src/models/Conversation.js";
import Message from "../src/models/Message.js";

const URI = process.env.TEST_MONGO_URI || "mongodb://127.0.0.1:27027/persistent-tutor-test";
let server, base, calls, fail;
setModelForTests({
  async invoke(messages) {
    calls.push(messages);
    if (fail) throw new Error("provider down");
    return { text: `reply ${calls.length}` };
  },
});
function startServer() {
  server = createApp(createMongoStore()).listen(0);
  base = `http://127.0.0.1:${server.address().port}/api`;
}
async function chat(conversationId, prompt) {
  const r = await fetch(`${base}/tutor/chat`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ conversationId, prompt }) });
  return { status: r.status, body: await r.json() };
}
const get = async (path) => {
  const r = await fetch(base + path);
  return { status: r.status, body: await r.json() };
};
const counts = async (id) => ({ conversations: await Conversation.countDocuments({ _id: id }), messages: await Message.countDocuments({ conversationId: id }) });

before(async () => {
  await connectDB(URI);
  await mongoose.connection.dropDatabase();
  await Message.syncIndexes();
  startServer();
});
after(async () => {
  server.close();
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});
beforeEach(async () => {
  calls = [];
  fail = false;
  await Promise.all([Conversation.deleteMany({}), Message.deleteMany({})]);
});

test("first successful turn → 1 conversation + 2 messages; title = first prompt (≤100 chars)", async () => {
  const prompt = "I am a beginner learning closures. ".repeat(4);
  const r = await chat("chat-1", prompt);
  assert.deepEqual(r, { status: 200, body: { conversationId: "chat-1", response: "reply 1" } });
  assert.deepEqual(await counts("chat-1"), { conversations: 1, messages: 2 });
  const conv = await Conversation.findById("chat-1").lean();
  assert.equal(conv.title, prompt.trim().slice(0, 100));
  assert.equal(conv.title.length, 100);
});

test("second turn: same metadata (title + createdAt kept, updatedAt moves), 4 messages, history sent in order", async () => {
  await chat("chat-1", "My preferred language is JavaScript");
  const first = await Conversation.findById("chat-1").lean();
  await new Promise((r) => setTimeout(r, 15));
  await chat("chat-1", "Which language do I prefer?");
  const second = await Conversation.findById("chat-1").lean();
  assert.equal(second.title, first.title);
  assert.equal(+second.createdAt, +first.createdAt);
  assert.ok(second.updatedAt > first.updatedAt);
  assert.deepEqual(await counts("chat-1"), { conversations: 1, messages: 4 });
  assert.deepEqual(calls[1].map((m) => m.role), ["system", "user", "assistant", "user"]);
  assert.deepEqual(calls[1].slice(1).map((m) => m.content), ["My preferred language is JavaScript", "reply 1", "Which language do I prefer?"]);
});

test("restart: a brand-new app + store reads the stored history from MongoDB", async () => {
  await chat("chat-1", "My preferred language is JavaScript");
  server.close();
  startServer(); // nothing kept in RAM
  await chat("chat-1", "Which language do I prefer?");
  assert.equal(calls[1].length, 4);
  assert.equal(calls[1][1].content, "My preferred language is JavaScript");
});

test("a different ID gets none of the first conversation's messages", async () => {
  await chat("chat-1", "My preferred language is JavaScript");
  await chat("chat-2", "Which language do I prefer?");
  assert.deepEqual(calls[1].map((m) => m.role), ["system", "user"]);
});

test("GET /conversations: id/title/updatedAt only, latest activity first", async () => {
  await chat("chat-old", "first conversation");
  await new Promise((r) => setTimeout(r, 15));
  await chat("chat-new", "second conversation");
  await new Promise((r) => setTimeout(r, 15));
  await chat("chat-old", "chat-old is active again");
  const { status, body } = await get("/conversations");
  assert.equal(status, 200);
  assert.deepEqual(body.map((c) => c.id), ["chat-old", "chat-new"]);
  assert.deepEqual(Object.keys(body[0]).sort(), ["id", "title", "updatedAt"]);
  assert.equal(body[0].title, "first conversation");
  assert.equal(calls.length, 3); // listing never calls the model
});

test("GET messages: chronological role/content; unknown → 404; invalid → 400", async () => {
  await chat("chat-1", "q1");
  await chat("chat-1", "q2");
  const { status, body } = await get("/conversations/chat-1/messages");
  assert.equal(status, 200);
  assert.deepEqual(body, { conversationId: "chat-1", messages: [
    { role: "user", content: "q1" }, { role: "assistant", content: "reply 1" },
    { role: "user", content: "q2" }, { role: "assistant", content: "reply 2" },
  ] });
  assert.equal((await get("/conversations/nope/messages")).status, 404);
  assert.equal((await get("/conversations/bad%20id/messages")).status, 400);
});

test("equal createdAt timestamps are ordered by _id", async () => {
  const t = new Date("2026-12-14T10:00:00Z");
  const ids = [1, 2, 3, 4].map(() => new mongoose.Types.ObjectId());
  await Conversation.create({ _id: "tie", title: "tie" });
  // Inserted out of order on purpose, all with the same createdAt.
  await Message.collection.insertMany([
    { _id: ids[2], conversationId: "tie", role: "user", content: "third", createdAt: t, updatedAt: t },
    { _id: ids[0], conversationId: "tie", role: "user", content: "first", createdAt: t, updatedAt: t },
    { _id: ids[3], conversationId: "tie", role: "assistant", content: "fourth", createdAt: t, updatedAt: t },
    { _id: ids[1], conversationId: "tie", role: "assistant", content: "second", createdAt: t, updatedAt: t },
  ]);
  const { body } = await get("/conversations/tie/messages");
  assert.deepEqual(body.messages.map((m) => m.content), ["first", "second", "third", "fourth"]);
});

test("provider failure → 502 and nothing written (new and existing conversations)", async () => {
  fail = true;
  assert.equal((await chat("chat-new", "hello")).status, 502);
  assert.deepEqual(await counts("chat-new"), { conversations: 0, messages: 0 });
  fail = false;
  await chat("chat-1", "q1");
  fail = true;
  assert.equal((await chat("chat-1", "q2")).status, 502);
  assert.deepEqual(await counts("chat-1"), { conversations: 1, messages: 2 });
});

test("validation → 400 with no model call and no writes", async () => {
  for (const [id, prompt] of [[undefined, "hi"], ["bad id", "hi"], ["x".repeat(101), "hi"], ["chat-1", ""], ["chat-1", "   "]]) {
    assert.equal((await chat(id, prompt)).status, 400);
  }
  assert.equal(calls.length, 0);
  assert.equal(await Message.countDocuments(), 0);
});

test("database unavailable → controlled 500, no false success, model not called", async () => {
  await mongoose.disconnect();
  const r = await chat("chat-1", "hello");
  assert.equal(r.status, 500);
  assert.match(r.body.error, /not saved/);
  assert.equal((await get("/conversations")).status, 500);
  assert.equal(calls.length, 0);
  await connectDB(URI);
});

test("DELETE clears messages and metadata → 204, then GET messages → 404", async () => {
  await chat("chat-1", "q1");
  const r = await fetch(`${base}/tutor/conversations/chat-1`, { method: "DELETE" });
  assert.equal(r.status, 204);
  assert.deepEqual(await counts("chat-1"), { conversations: 0, messages: 0 });
  assert.equal((await get("/conversations/chat-1/messages")).status, 404);
});
