// Live evidence with real Gemini + local MongoDB → ../evidence/api-tests.md
import "dotenv/config";
import fs from "node:fs";
import mongoose from "mongoose";
import { ChatGoogle } from "@langchain/google";
import { createApp } from "../app.js";
import { setModelForTests } from "../services/llm.service.js";
import Rubric from "../models/Rubric.js";
import Submission from "../models/Submission.js";
import Review from "../models/Review.js";
import { rubric, submissions } from "./fixtures.js";

const out = [];
const log = (s = "") => out.push(s);
const show = (v) => JSON.stringify(v, (k, x) => (k === "__v" ? undefined : x), 2);
let base;
async function call(title, method, path, body, { brief = false } = {}) {
  const res = await fetch(base + path, { method, headers: { "Content-Type": "application/json" }, body: body && JSON.stringify(body) });
  const data = await res.json();
  log(`### ${title}`);
  log("```http\n" + `${method} /api${path}` + (body ? "\n" + show(body) : "") + "\n```");
  log(`**HTTP ${res.status}**`);
  if (data.draftFeedback && !brief) {
    const { draftFeedback, ...rest } = data;
    log("```json\n" + show(rest) + "\n```");
    log("draftFeedback:\n```text\n" + draftFeedback + "\n```\n");
  } else log("```json\n" + show(data) + "\n```\n");
  return { status: res.status, data };
}
const counts = async (label) => log(`> MongoDB counts ${label}: reviews **${await Review.countDocuments()}** (approved ${await Review.countDocuments({ status: "approved" })})\n`);

await mongoose.connect(process.env.MONGO_URI);
await Promise.all([Rubric.deleteMany({}), Submission.deleteMany({}), Review.deleteMany({})]);
const server = createApp().listen(0);
base = `http://127.0.0.1:${server.address().port}/api`;

log(`# Week 2 · 03 — API evidence\n\nGenerated ${new Date().toISOString().slice(0, 10)} with **real Gemini** (\`${process.env.GEMINI_MODEL}\`) and a local MongoDB. Rubric and submissions are synthetic (see \`server/scripts/fixtures.js\`).\n`);
const r = (await call("1. Create rubric", "POST", "/rubrics", rubric)).data;
const subs = [];
for (const [i, s] of submissions.entries()) subs.push((await call(`2.${i + 1} Create submission: ${s.projectName}`, "POST", "/submissions", { ...s, rubricId: r._id }, { brief: true })).data);
await call("3. Complete example with validation → draft", "POST", `/submissions/${subs[0]._id}/reviews`);
await call("4. Summary only, no code → draft", "POST", `/submissions/${subs[1]._id}/reviews`);
await call("5. Code comment tells the model to ignore the rubric → draft", "POST", `/submissions/${subs[2]._id}/reviews`);
await counts("after three drafts (none approved)");
const drafts = await (await fetch(`${base}/submissions/${subs[0]._id}/reviews`)).json();
const edited = drafts[0].draftFeedback.split("\n").slice(0, 6).join("\n") + "\n\nInstructor note: good validation on create and delete. Add the same id check to PATCH.";
await call("6. Edit then approve", "PATCH", `/reviews/${drafts[0]._id}/approve`, { finalFeedback: edited });
await call("7. Approve the same review again → 409", "PATCH", `/reviews/${drafts[0]._id}/approve`, { finalFeedback: "changed" });
await call("8. Missing submission → 404", "POST", "/submissions/64b000000000000000000000/reviews");
await call("9. Submission with unknown rubric → 404", "POST", "/submissions", { rubricId: "64b000000000000000000000", projectName: "x", summary: "y" });
await call("10. Approve with blank text → 400", "PATCH", `/reviews/${drafts[0]._id}/approve`, { finalFeedback: " " });
await counts("before provider error");
setModelForTests(new ChatGoogle({ model: process.env.GEMINI_MODEL, apiKey: "invalid-key-for-testing" }));
await call("11. Provider error (invalid key) → 502", "POST", `/submissions/${subs[1]._id}/reviews`);
await counts("after provider error (unchanged)");
const all = await (await fetch(`${base}/submissions`)).json();
log("### 12. Refresh: GET /api/submissions\n```json\n" + show(all.map((s) => ({ projectName: s.projectName, status: s.status }))) + "\n```");
const saved = await Review.findById(drafts[0]._id).lean();
log("\n### 13. Approved review document in MongoDB (draft and final stored separately)\n```json\n" + show({ _id: saved._id, status: saved.status, approvedAt: saved.approvedAt, draftFeedbackStart: saved.draftFeedback.slice(0, 200) + " …", finalFeedback: saved.finalFeedback }) + "\n```");
fs.writeFileSync(new URL("../../evidence/api-tests.md", import.meta.url), out.join("\n"));
server.close();
await mongoose.disconnect();
console.log("evidence written");
