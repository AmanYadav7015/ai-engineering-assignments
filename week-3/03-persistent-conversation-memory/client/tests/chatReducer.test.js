import { test } from "node:test";
import assert from "node:assert/strict";
import { chatReducer, initState } from "../src/state/chatReducer.js";

const run = (state, ...actions) => actions.reduce(chatReducer, state);

test("initial state: one chat with its own ID and empty transcript", () => {
  const s = initState("A");
  assert.equal(s.activeId, "A");
  assert.deepEqual(s.chats.A.messages, []);
});

test("New Chat gets a new ID, a blank transcript and becomes active", () => {
  const s = run(initState("A"), { type: "sendStart", chatId: "A", text: "hi" }, { type: "sendSuccess", chatId: "A", response: "hello" }, { type: "new", id: "B" });
  assert.equal(s.activeId, "B");
  assert.deepEqual(s.chats.B.messages, []);
  assert.equal(s.chats.A.messages.length, 2);
  assert.deepEqual(s.order, ["B", "A"]);
});

test("title comes from the first message, not later ones", () => {
  const s = run(initState("A"), { type: "sendStart", chatId: "A", text: "Explain closures in JavaScript please, with an example" }, { type: "sendSuccess", chatId: "A", response: "r" }, { type: "sendStart", chatId: "A", text: "second" });
  assert.equal(s.chats.A.title, "Explain closures in JavaScript please, w…");
});

test("switching restores each chat's transcript", () => {
  let s = run(initState("A"), { type: "sendStart", chatId: "A", text: "a1" }, { type: "sendSuccess", chatId: "A", response: "ra1" }, { type: "new", id: "B" });
  s = run(s, { type: "sendStart", chatId: "B", text: "b1" }, { type: "sendSuccess", chatId: "B", response: "rb1" }, { type: "select", id: "A" });
  assert.deepEqual(s.chats[s.activeId].messages.map((m) => m.content), ["a1", "ra1"]);
});

test("switching and New Chat are blocked while a request is pending", () => {
  const s = run(initState("A"), { type: "new", id: "B" }, { type: "select", id: "A" }, { type: "sendStart", chatId: "A", text: "q" });
  assert.equal(run(s, { type: "select", id: "B" }).activeId, "A");
  assert.equal(run(s, { type: "new", id: "C" }).chats.C, undefined);
});

test("a reply is appended to the ORIGINATING chat even if the active chat changed", () => {
  // Simulate a state where the active chat differs from the request's chat.
  let s = run(initState("A"), { type: "new", id: "B" }, { type: "sendStart", chatId: "A", text: "from A" });
  s = { ...s, activeId: "B" };
  s = chatReducer(s, { type: "sendSuccess", chatId: "A", response: "answer for A" });
  assert.deepEqual(s.chats.A.messages.map((m) => m.content), ["from A", "answer for A"]);
  assert.deepEqual(s.chats.B.messages, []);
});

test("failure: no assistant message is invented; user message marked failed; error kept per chat", () => {
  const s = run(initState("A"), { type: "sendStart", chatId: "A", text: "q" }, { type: "sendFailure", chatId: "A", error: "The AI service failed" });
  assert.deepEqual(s.chats.A.messages, [{ role: "user", content: "q", status: "failed" }]);
  assert.equal(s.errors.A, "The AI service failed");
  assert.equal(s.pendingId, null);
});

test("bonus clear: empties only that chat", () => {
  const s = run(initState("A"), { type: "sendStart", chatId: "A", text: "q" }, { type: "sendSuccess", chatId: "A", response: "r" }, { type: "new", id: "B" }, { type: "sendStart", chatId: "B", text: "qb" }, { type: "sendSuccess", chatId: "B", response: "rb" }, { type: "clear", chatId: "A" });
  assert.deepEqual(s.chats.A.messages, []);
  assert.equal(s.chats.B.messages.length, 2);
});

test("state updates are immutable", () => {
  const s0 = initState("A");
  const s1 = chatReducer(s0, { type: "sendStart", chatId: "A", text: "q" });
  assert.notEqual(s0.chats, s1.chats);
  assert.deepEqual(s0.chats.A.messages, []);
});

test("hydrate: saved chats are added unloaded, under the local new chat, without overwriting local chats", () => {
  const s = run(initState("local"), { type: "hydrate", conversations: [{ id: "srv-2", title: "Recent" }, { id: "srv-1", title: "Older" }] });
  assert.deepEqual(s.order, ["local", "srv-2", "srv-1"]);
  assert.equal(s.chats["srv-2"].loaded, false);
  assert.equal(s.chats["srv-2"].title, "Recent");
  assert.equal(s.chats.local.loaded, true);
});

test("loaded: fills the transcript of the opened chat", () => {
  let s = run(initState("local"), { type: "hydrate", conversations: [{ id: "srv-1", title: "Older" }] }, { type: "select", id: "srv-1" });
  s = chatReducer(s, { type: "loaded", chatId: "srv-1", messages: [{ role: "user", content: "q" }, { role: "assistant", content: "a" }] });
  assert.equal(s.chats["srv-1"].loaded, true);
  assert.equal(s.chats["srv-1"].messages.length, 2);
});
