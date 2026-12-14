// Bonus: dependency-free unit tests for the memory stores (node:test).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createStore } from "../src/memory/index.js";

test("map: unseen ID → empty history", () => {
  assert.deepEqual(createStore("map").getHistory("new-chat"), []);
});

test("map: turns are stored per ID in chronological order", () => {
  const s = createStore("map");
  s.appendTurn("a", "q1", "r1");
  s.appendTurn("b", "qb", "rb");
  s.appendTurn("a", "q2", "r2");
  assert.deepEqual(s.getHistory("a").map((m) => `${m.role}:${m.content}`), ["user:q1", "assistant:r1", "user:q2", "assistant:r2"]);
  assert.deepEqual(s.getHistory("b").map((m) => m.content), ["qb", "rb"]);
});

test("map: getHistory returns a copy", () => {
  const s = createStore("map");
  s.appendTurn("a", "q", "r");
  s.getHistory("a").push({ role: "user", content: "injected" });
  assert.equal(s.getHistory("a").length, 2);
});

test("map: clear removes one conversation only; reusing the ID starts empty", () => {
  const s = createStore("map");
  s.appendTurn("a", "q", "r");
  s.appendTurn("b", "q", "r");
  assert.equal(s.clear("a"), true);
  assert.deepEqual(s.getHistory("a"), []);
  assert.equal(s.getHistory("b").length, 2);
  assert.equal(s.clear("never-existed"), false);
  assert.equal(s.size(), 1);
});

test("map: a new store (= server restart) has no history", () => {
  const before = createStore("map");
  before.appendTurn("a", "q", "r");
  assert.deepEqual(createStore("map").getHistory("a"), []);
});

test("array: one shared history, so chat B sees chat A (the bug Map fixes)", () => {
  const s = createStore("array");
  s.appendTurn("chat-A", "My preferred language is JavaScript", "Noted");
  assert.equal(s.getHistory("chat-B")[0].content, "My preferred language is JavaScript");
});

test("stateless: never remembers", () => {
  const s = createStore("stateless");
  s.appendTurn("a", "q", "r");
  assert.deepEqual(s.getHistory("a"), []);
});

test("unknown mode throws", () => {
  assert.throws(() => createStore("redis"), /MEMORY_MODE/);
});
