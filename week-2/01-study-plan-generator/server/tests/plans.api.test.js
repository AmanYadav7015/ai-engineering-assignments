// Integration tests: real MongoDB (separate test database), fake model.
import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { createApp } from "../app.js";
import { setModelForTests } from "../services/llm.service.js";
import StudyGoal from "../models/StudyGoal.js";
import StudyPlan from "../models/StudyPlan.js";

const MONGO = process.env.TEST_MONGO_URI || "mongodb://127.0.0.1:27027/studypilot-test";
let server, base, modelCalls, nextAnswer;

const fakeModel = {
  async invoke(messages) {
    modelCalls.push(messages);
    if (nextAnswer instanceof Error) throw nextAnswer;
    return { text: nextAnswer };
  },
};

function daysFromToday(n) {
  const d = new Date();
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + n));
}
async function post(path, body) {
  const res = await fetch(base + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return { status: res.status, body: await res.json() };
}
const reactGoal = () => StudyGoal.create({ subject: "React", topics: ["Hooks", "Routing", "Redux"], deadline: daysFromToday(4), hoursPerDay: 1.5, proficiency: "Beginner" });

before(async () => {
  await mongoose.connect(MONGO, { serverSelectionTimeoutMS: 3000 });
  await mongoose.connection.dropDatabase();
  await StudyPlan.syncIndexes();
  setModelForTests(fakeModel);
  server = createApp().listen(0);
  base = `http://127.0.0.1:${server.address().port}/api`;
});
after(async () => {
  server.close();
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});
beforeEach(async () => {
  modelCalls = [];
  nextAnswer = "Day 1 (1.5 hours): Hooks\nTotal: 7.5 hours";
  await StudyPlan.deleteMany({});
  await StudyGoal.deleteMany({});
});

test("preview: 5 days, 7.5 hours, goal data in the prompt, nothing saved", async () => {
  const goal = await reactGoal();
  const { status, body } = await post("/plans/preview", { goalId: goal.id });
  assert.equal(status, 200);
  assert.equal(body.days, 5);
  assert.equal(body.availableHours, 7.5);
  assert.equal(body.goalVersion, goal.updatedAt.toISOString());
  assert.ok(body.generatedPlan.startsWith("Day 1"));
  const prompt = modelCalls[0][1].content;
  for (const text of ["Hooks", "Routing", "Redux", "Beginner", "Number of days (today and the deadline both included): 5", "Total time budget: 7.5 hours"]) {
    assert.ok(prompt.includes(text), `prompt contains ${text}`);
  }
  assert.equal(await StudyPlan.countDocuments(), 0);
});

test("regenerate (two previews) still saves nothing", async () => {
  const goal = await reactGoal();
  await post("/plans/preview", { goalId: goal.id });
  await post("/plans/preview", { goalId: goal.id });
  assert.equal(modelCalls.length, 2);
  assert.equal(await StudyPlan.countDocuments(), 0);
});

test("deadline today gives a one-day plan", async () => {
  const goal = await StudyGoal.create({ subject: "JS", topics: ["Closures"], deadline: daysFromToday(0), hoursPerDay: 2 });
  const { status, body } = await post("/plans/preview", { goalId: goal.id });
  assert.equal(status, 200);
  assert.equal(body.days, 1);
  assert.equal(body.availableHours, 2);
});

test("past deadline and over 30 days: 400 and the model is never called", async () => {
  const past = await StudyGoal.create({ subject: "Old", topics: ["x"], deadline: daysFromToday(-1), hoursPerDay: 1 });
  const long = await StudyGoal.create({ subject: "Long", topics: ["x"], deadline: daysFromToday(30), hoursPerDay: 1 });
  assert.equal((await post("/plans/preview", { goalId: past.id })).status, 400);
  assert.equal((await post("/plans/preview", { goalId: long.id })).status, 400);
  assert.equal(modelCalls.length, 0);
});

test("invalid ID → 400, unknown ID → 404, missing body → 400", async () => {
  assert.equal((await post("/plans/preview", { goalId: "abc" })).status, 400);
  assert.equal((await post("/plans/preview", {})).status, 400);
  assert.equal((await post("/plans/preview", { goalId: new mongoose.Types.ObjectId().toString() })).status, 404);
  assert.equal(modelCalls.length, 0);
});

test("empty model answer and provider failure → 502, nothing saved", async () => {
  const goal = await reactGoal();
  nextAnswer = "   ";
  assert.equal((await post("/plans/preview", { goalId: goal.id })).status, 502);
  nextAnswer = new Error("quota exceeded");
  assert.equal((await post("/plans/preview", { goalId: goal.id })).status, 502);
  assert.equal(await StudyPlan.countDocuments(), 0);
});

test("confirm saves exactly one ai plan with the right goalId, without calling the model", async () => {
  const goal = await reactGoal();
  const preview = (await post("/plans/preview", { goalId: goal.id })).body;
  const callsBefore = modelCalls.length;
  const edited = preview.generatedPlan + "\n(I moved Redux to day 4)";
  const { status, body } = await post("/plans/confirm", { goalId: goal.id, goalVersion: preview.goalVersion, previewId: preview.previewId, generatedPlan: edited });
  assert.equal(status, 201);
  assert.equal(body.source, "ai");
  assert.equal(body.goalId, goal.id);
  assert.equal(body.generatedPlan, edited);
  assert.equal(modelCalls.length, callsBefore);
  assert.equal(await StudyPlan.countDocuments({ goalId: goal._id, source: "ai" }), 1);
});

test("bonus: confirming the same preview twice → 409, still one plan", async () => {
  const goal = await reactGoal();
  const p = (await post("/plans/preview", { goalId: goal.id })).body;
  const body = { goalId: goal.id, goalVersion: p.goalVersion, previewId: p.previewId, generatedPlan: p.generatedPlan };
  assert.equal((await post("/plans/confirm", body)).status, 201);
  assert.equal((await post("/plans/confirm", body)).status, 409);
  assert.equal(await StudyPlan.countDocuments(), 1);
});

test("goal edited after preview → 409 stale, nothing saved", async () => {
  const goal = await reactGoal();
  const p = (await post("/plans/preview", { goalId: goal.id })).body;
  await new Promise((r) => setTimeout(r, 5));
  await fetch(`${base}/goals/${goal.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ hoursPerDay: 3 }) });
  const res = await post("/plans/confirm", { goalId: goal.id, goalVersion: p.goalVersion, generatedPlan: p.generatedPlan });
  assert.equal(res.status, 409);
  assert.equal(await StudyPlan.countDocuments(), 0);
});

test("confirm rejects blank text, text over 50,000 characters and missing version", async () => {
  const goal = await reactGoal();
  const v = goal.updatedAt.toISOString();
  assert.equal((await post("/plans/confirm", { goalId: goal.id, goalVersion: v, generatedPlan: "   " })).status, 400);
  assert.equal((await post("/plans/confirm", { goalId: goal.id, goalVersion: v, generatedPlan: "x".repeat(50001) })).status, 400);
  assert.equal((await post("/plans/confirm", { goalId: goal.id, generatedPlan: "Day 1" })).status, 400);
  assert.equal((await post("/plans/confirm", { goalId: "nope", goalVersion: v, generatedPlan: "Day 1" })).status, 400);
  assert.equal(await StudyPlan.countDocuments(), 0);
});

test("confirm re-checks the date: an expired goal cannot be saved", async () => {
  const goal = await StudyGoal.create({ subject: "Old", topics: ["x"], deadline: daysFromToday(-1), hoursPerDay: 1 });
  const res = await post("/plans/confirm", { goalId: goal.id, goalVersion: goal.updatedAt.toISOString(), generatedPlan: "Day 1" });
  assert.equal(res.status, 400);
});
