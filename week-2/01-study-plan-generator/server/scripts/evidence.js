// Runs the acceptance scenarios against the running server (real Gemini, real MongoDB)
// and writes sanitized request/response evidence to ../evidence/api-tests.md.
import "dotenv/config";
import fs from "node:fs";
import mongoose from "mongoose";
import StudyGoal from "../models/StudyGoal.js";
import StudyPlan from "../models/StudyPlan.js";

const BASE = `http://localhost:${process.env.PORT || 8001}/api`;
const out = [];
const log = (s = "") => out.push(s);
const short = (v) => {
  const s = JSON.stringify(v, (k, x) => (typeof x === "string" && x.length > 600 ? x.slice(0, 600) + ` …[${x.length} chars]` : x), 2);
  return s;
};
async function call(title, method, path, body) {
  const res = await fetch(BASE + path, { method, headers: { "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
  const data = res.status === 204 ? null : await res.json();
  log(`### ${title}`);
  log("```http");
  log(`${method} /api${path}`);
  if (body !== undefined) log(short(body));
  log("```");
  log(`**HTTP ${res.status}**`);
  log("```json");
  log(short(data));
  log("```");
  log();
  return { status: res.status, data };
}
const counts = async (label) => {
  const n = await StudyPlan.countDocuments();
  log(`> MongoDB \`studyplans\` count ${label}: **${n}**\n`);
  return n;
};

await mongoose.connect(process.env.MONGO_URI);
await StudyPlan.deleteMany({});
const byName = async (s) => (await StudyGoal.findOne({ subject: s })).id;
const react = await byName("React");
const today = await byName("JavaScript Closures (due today)");
const past = await byName("SQL Basics (past deadline)");
const long = await byName("System Design (too long)");

log(`# Week 2 · 01 — API evidence\n\nGenerated ${new Date().toISOString().slice(0, 10)} against a local server with **real Gemini** (\`${process.env.GEMINI_MODEL}\`) and a local MongoDB. Long plan texts are cut at 600 characters here; the full first plan is in [sample-plan.txt](sample-plan.txt).\n`);
await counts("before any request");
const p1 = await call("1. Preview: React goal, deadline today + 4, 1.5 h/day", "POST", "/plans/preview", { goalId: react });
fs.writeFileSync(new URL("../../evidence/sample-plan.txt", import.meta.url), p1.data.generatedPlan + "\n");
const p2 = await call("2. Regenerate (second preview, same goal)", "POST", "/plans/preview", { goalId: react });
await counts("after two previews (must still be 0)");
await call("3. Deadline today → one-day plan", "POST", "/plans/preview", { goalId: today });
await call("4. Past deadline → 400 (no model call)", "POST", "/plans/preview", { goalId: past });
await call("5. Deadline 46 days away → 400 (no model call)", "POST", "/plans/preview", { goalId: long });
await call("6. Invalid ID → 400", "POST", "/plans/preview", { goalId: "not-an-id" });
await call("7. Unknown ID → 404", "POST", "/plans/preview", { goalId: "64b000000000000000000000" });
await call("8. Confirm preview 2 (student-approved text)", "POST", "/plans/confirm", { goalId: react, goalVersion: p2.data.goalVersion, previewId: p2.data.previewId, generatedPlan: p2.data.generatedPlan });
await counts("after confirm (must be 1)");
await call("9. Bonus: confirm the same preview again → 409", "POST", "/plans/confirm", { goalId: react, goalVersion: p2.data.goalVersion, previewId: p2.data.previewId, generatedPlan: p2.data.generatedPlan });
const goalBefore = (await StudyGoal.findById(react)).hoursPerDay;
await call("10. Edit the goal after preview 1 (hoursPerDay 1.5 → 2)", "PATCH", `/goals/${react}`, { hoursPerDay: 2 });
await call("11. Confirm the stale preview 1 → 409", "POST", "/plans/confirm", { goalId: react, goalVersion: p1.data.goalVersion, previewId: p1.data.previewId, generatedPlan: p1.data.generatedPlan });
await call("12. Confirm blank text → 400", "POST", "/plans/confirm", { goalId: react, goalVersion: p1.data.goalVersion, generatedPlan: "   " });
await counts("at the end (still 1)");
await StudyGoal.findByIdAndUpdate(react, { hoursPerDay: goalBefore });
const saved = await StudyPlan.findOne().lean();
log("### Saved document in MongoDB");
log("```json");
log(short({ _id: saved._id, goalId: saved.goalId, title: saved.title, source: saved.source, previewId: saved.previewId, generatedPlan: saved.generatedPlan, createdAt: saved.createdAt }));
log("```");
fs.writeFileSync(new URL("../../evidence/api-tests.md", import.meta.url), out.join("\n"));
await mongoose.disconnect();
console.log("evidence written");
