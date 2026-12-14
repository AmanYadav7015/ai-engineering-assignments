// Seeds synthetic goals for the acceptance tests. Safe to re-run.
import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import StudyGoal from "../models/StudyGoal.js";

function daysFromToday(n) {
  const d = new Date();
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + n));
}

const goals = [
  { subject: "React", topics: ["Hooks", "Routing", "Redux"], deadline: daysFromToday(4), hoursPerDay: 1.5, proficiency: "Beginner" },
  { subject: "JavaScript Closures (due today)", topics: ["Scope", "Closures"], deadline: daysFromToday(0), hoursPerDay: 2, proficiency: "Intermediate" },
  { subject: "SQL Basics (past deadline)", topics: ["SELECT", "JOIN"], deadline: daysFromToday(-2), hoursPerDay: 1, proficiency: "Beginner" },
  { subject: "System Design (too long)", topics: ["Caching", "Queues"], deadline: daysFromToday(45), hoursPerDay: 1, proficiency: "Advanced" },
];

await connectDB();
for (const g of goals) {
  await StudyGoal.findOneAndUpdate({ subject: g.subject }, g, { upsert: true, runValidators: true });
}
console.table((await StudyGoal.find().lean()).map((g) => ({ id: String(g._id), subject: g.subject, deadline: g.deadline.toISOString().slice(0, 10), hoursPerDay: g.hoursPerDay })));
await mongoose.disconnect();
