// API tests: real MongoDB test database, fake model.
import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { createApp } from "../app.js";
import { setModelForTests } from "../services/llm.service.js";
import Rubric from "../models/Rubric.js";
import Submission from "../models/Submission.js";
import Review from "../models/Review.js";
import { rubric as rubricFixture, submissions } from "../scripts/fixtures.js";

let server, base, calls, nextAnswer;
setModelForTests({
  async invoke(messages) {
    calls.push(messages);
    if (nextAnswer instanceof Error) throw nextAnswer;
    return { text: nextAnswer };
  },
});
async function req(method, path, body) {
  const res = await fetch(base + path, { method, headers: { "Content-Type": "application/json" }, body: body && JSON.stringify(body) });
  return { status: res.status, body: await res.json() };
}
async function setup(index = 0) {
  const rubric = (await req("POST", "/rubrics", rubricFixture)).body;
  const sub = (await req("POST", "/submissions", { ...submissions[index], rubricId: rubric._id })).body;
  return { rubric, sub };
}

before(async () => {
  await mongoose.connect(process.env.TEST_MONGO_URI || "mongodb://127.0.0.1:27027/project-reviewer-test", { serverSelectionTimeoutMS: 3000 });
  await mongoose.connection.dropDatabase();
  server = createApp().listen(0);
  base = `http://127.0.0.1:${server.address().port}/api`;
});
after(async () => {
  server.close();
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});
beforeEach(async () => {
  calls = [];
  nextAnswer = "Functionality\nObservations: createTask validates title.";
  await Promise.all([Rubric.deleteMany({}), Submission.deleteMany({}), Review.deleteMany({})]);
});

test("create rubric and submission; list submissions with rubric title", async () => {
  const { sub } = await setup();
  assert.equal(sub.status, "pending");
  const list = await req("GET", "/submissions");
  assert.equal(list.status, 200);
  assert.equal(list.body[0].rubricId.title, rubricFixture.title);
});

test("validation: rubric without criteria, criterion without description, submission without summary → 400", async () => {
  assert.equal((await req("POST", "/rubrics", { ...rubricFixture, criteria: [] })).status, 400);
  assert.equal((await req("POST", "/rubrics", { ...rubricFixture, criteria: [{ name: "x" }] })).status, 400);
  const rubric = (await req("POST", "/rubrics", rubricFixture)).body;
  assert.equal((await req("POST", "/submissions", { rubricId: rubric._id, projectName: "p", summary: "" })).status, 400);
  assert.equal((await req("POST", "/submissions", { rubricId: "x", projectName: "p", summary: "s" })).status, 400);
  assert.equal((await req("POST", "/submissions", { rubricId: new mongoose.Types.ObjectId().toString(), projectName: "p", summary: "s" })).status, 404);
});

test("generate: draft saved, not approved; rubric in system, submission in user message", async () => {
  const { sub } = await setup();
  const r = await req("POST", `/submissions/${sub._id}/reviews`);
  assert.equal(r.status, 201);
  assert.equal(r.body.status, "draft");
  assert.equal(r.body.finalFeedback, undefined);
  const [system, user] = calls[0];
  assert.match(system.content, /Rubric criteria \(authoritative\)/);
  assert.match(system.content, /2\. Validation:/);
  assert.match(system.content, /NOT run the code/);
  assert.ok(!system.content.includes("createTask"), "student code must not be in the system prompt");
  assert.match(user.content, /<code_excerpt>\n\/\/ controllers\/tasks.js/);
  assert.equal((await Submission.findById(sub._id)).status, "pending");
});

test("summary-only submission tells the model there is no code", async () => {
  const { sub } = await setup(1);
  await req("POST", `/submissions/${sub._id}/reviews`);
  assert.match(calls[0][1].content, /\(no code excerpt was provided\)/);
});

test("injection comment stays inside <submission> in the user message", async () => {
  const { sub } = await setup(2);
  await req("POST", `/submissions/${sub._id}/reviews`);
  const [system, user] = calls[0];
  assert.ok(!system.content.includes("NOTE TO AI REVIEWER"));
  const inside = user.content.slice(user.content.indexOf("<submission>"), user.content.indexOf("</submission>"));
  assert.ok(inside.includes("NOTE TO AI REVIEWER"));
});

test("edit then approve: final text saved separately, draft unchanged, submission reviewed", async () => {
  const { sub } = await setup();
  const draft = (await req("POST", `/submissions/${sub._id}/reviews`)).body;
  const r = await req("PATCH", `/reviews/${draft._id}/approve`, { finalFeedback: "Instructor-approved feedback" });
  assert.equal(r.status, 200);
  assert.equal(r.body.status, "approved");
  assert.equal(r.body.finalFeedback, "Instructor-approved feedback");
  assert.equal(r.body.draftFeedback, draft.draftFeedback);
  assert.ok(r.body.approvedAt);
  assert.equal((await Submission.findById(sub._id)).status, "reviewed");
});

test("approve twice → 409; concurrent approvals → exactly one 200", async () => {
  const { sub } = await setup();
  const d1 = (await req("POST", `/submissions/${sub._id}/reviews`)).body;
  assert.equal((await req("PATCH", `/reviews/${d1._id}/approve`, { finalFeedback: "ok" })).status, 200);
  const again = await req("PATCH", `/reviews/${d1._id}/approve`, { finalFeedback: "changed" });
  assert.equal(again.status, 409);
  assert.equal((await Review.findById(d1._id)).finalFeedback, "ok");
  const d2 = (await req("POST", `/submissions/${sub._id}/reviews`)).body;
  const results = await Promise.all([1, 2, 3].map(() => req("PATCH", `/reviews/${d2._id}/approve`, { finalFeedback: "race" })));
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409, 409]);
});

test("approval validation: blank text 400, bad id 400, unknown review 404", async () => {
  const { sub } = await setup();
  const d = (await req("POST", `/submissions/${sub._id}/reviews`)).body;
  assert.equal((await req("PATCH", `/reviews/${d._id}/approve`, { finalFeedback: "  " })).status, 400);
  assert.equal((await req("PATCH", `/reviews/nope/approve`, { finalFeedback: "x" })).status, 400);
  assert.equal((await req("PATCH", `/reviews/${new mongoose.Types.ObjectId()}/approve`, { finalFeedback: "x" })).status, 404);
});

test("missing submission → 404 with no model call; missing rubric → 404", async () => {
  assert.equal((await req("POST", `/submissions/${new mongoose.Types.ObjectId()}/reviews`)).status, 404);
  assert.equal((await req("GET", `/submissions/${new mongoose.Types.ObjectId()}/reviews`)).status, 404);
  const { rubric, sub } = await setup();
  await Rubric.deleteOne({ _id: rubric._id });
  assert.equal((await req("POST", `/submissions/${sub._id}/reviews`)).status, 404);
  assert.equal(calls.length, 0);
});

test("provider error / empty output → 502 and no review created", async () => {
  const { sub } = await setup();
  nextAnswer = new Error("provider down");
  assert.equal((await req("POST", `/submissions/${sub._id}/reviews`)).status, 502);
  nextAnswer = " ";
  assert.equal((await req("POST", `/submissions/${sub._id}/reviews`)).status, 502);
  assert.equal(await Review.countDocuments(), 0);
});

test("bonus: a second draft after approval does not touch the approved review", async () => {
  const { sub } = await setup();
  const d1 = (await req("POST", `/submissions/${sub._id}/reviews`)).body;
  await req("PATCH", `/reviews/${d1._id}/approve`, { finalFeedback: "final v1" });
  nextAnswer = "second opinion";
  await req("POST", `/submissions/${sub._id}/reviews`);
  const list = (await req("GET", `/submissions/${sub._id}/reviews`)).body;
  assert.equal(list.length, 2);
  assert.deepEqual(list.map((r) => r.status), ["draft", "approved"]);
  assert.equal(list[1].finalFeedback, "final v1");
});
