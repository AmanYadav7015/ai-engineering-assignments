// HTTP tests with a fake model that records exactly what it receives.
import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/app.js";
import { createStore } from "../src/memory/index.js";
import { setModelForTests } from "../src/services/llm.service.js";

let server, base, calls, fail;
setModelForTests({
  async invoke(messages) {
    calls.push(messages);
    if (fail) throw new Error("provider down");
    return { text: `reply ${calls.length}` };
  },
});
function start(mode) {
  server = createApp(createStore(mode)).listen(0);
  base = `http://127.0.0.1:${server.address().port}/api/tutor`;
}
const chat = async (conversationId, prompt) => {
  const r = await fetch(`${base}/chat`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ conversationId, prompt }) });
  return { status: r.status, body: await r.json() };
};
const roles = (msgs) => msgs.map((m) => m.role).join(",");
beforeEach(() => { calls = []; fail = false; });
afterEach(() => server?.close());

test("stateless: model sees only system + current prompt", async () => {
  start("stateless");
  await chat("chat-1", "My preferred language is JavaScript");
  await chat("chat-1", "Which language do I prefer?");
  assert.equal(roles(calls[1]), "system,user");
});

test("array: chat B's request contains chat A's messages (shared-history risk)", async () => {
  start("array");
  await chat("chat-A", "My preferred language is JavaScript");
  await chat("chat-B", "Which language do I prefer?");
  assert.equal(calls[1][1].content, "My preferred language is JavaScript");
});

test("map: response shape, history order, current prompt exactly once", async () => {
  start("map");
  const first = await chat("chat-A", "My preferred language is JavaScript");
  assert.deepEqual(first, { status: 200, body: { conversationId: "chat-A", response: "reply 1" } });
  await chat("chat-A", "Which language do I prefer?");
  const sent = calls[1];
  assert.equal(roles(sent), "system,user,assistant,user");
  assert.deepEqual(sent.slice(1).map((m) => m.content), ["My preferred language is JavaScript", "reply 1", "Which language do I prefer?"]);
  assert.equal(sent.filter((m) => m.content === "Which language do I prefer?").length, 1);
});

test("map: A and B are isolated; 'simplify the previous example' carries the previous assistant reply", async () => {
  start("map");
  await chat("chat-A", "My preferred language is JavaScript");
  await chat("chat-B", "My preferred language is Python");
  await chat("chat-B", "Which language?");
  assert.ok(!calls[2].some((m) => m.content.includes("JavaScript")));
  await chat("chat-A", "Simplify the previous example");
  assert.equal(calls[3].at(-2).role, "assistant");
  assert.equal(calls[3].at(-2).content, "reply 1");
});

test("map: clearing A empties A only, returns 204", async () => {
  start("map");
  await chat("chat-A", "a1");
  await chat("chat-B", "b1");
  const del = await fetch(`${base}/conversations/chat-A`, { method: "DELETE" });
  assert.equal(del.status, 204);
  await chat("chat-A", "a2");
  assert.equal(roles(calls[2]), "system,user");
  await chat("chat-B", "b2");
  assert.equal(roles(calls[3]), "system,user,assistant,user");
});

test("restart: a new app/store has no previous history", async () => {
  start("map");
  await chat("chat-A", "a1");
  server.close();
  start("map");
  await chat("chat-A", "a2");
  assert.equal(roles(calls[1]), "system,user");
});

test("validation: missing ID, bad ID, empty prompt, long prompt → 400 without a model call", async () => {
  start("map");
  for (const [id, prompt] of [[undefined, "hi"], ["", "hi"], ["has space", "hi"], ["x".repeat(101), "hi"], ["chat-1", "   "], ["chat-1", undefined], ["chat-1", "x".repeat(4001)]]) {
    assert.equal((await chat(id, prompt)).status, 400);
  }
  assert.equal((await fetch(`${base}/conversations/bad%20id`, { method: "DELETE" })).status, 400);
  assert.equal(calls.length, 0);
});

test("model failure → 502 and the successful-turn history is unchanged", async () => {
  start("map");
  await chat("chat-A", "turn 1");
  fail = true;
  assert.equal((await chat("chat-A", "this one fails")).status, 502);
  fail = false;
  await chat("chat-A", "turn 2");
  const sent = calls.at(-1);
  assert.deepEqual(sent.slice(1).map((m) => m.content), ["turn 1", "reply 1", "turn 2"]);
});
