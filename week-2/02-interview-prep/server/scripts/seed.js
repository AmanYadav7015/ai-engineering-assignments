// Two synthetic profiles at different levels. Safe to re-run.
import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import InterviewProfile from "../models/InterviewProfile.js";

const profiles = [
  { role: "Frontend Developer", experienceLevel: "Intermediate", topics: ["JavaScript", "React", "browser APIs"] },
  { role: "Frontend Developer", experienceLevel: "Beginner", topics: ["JavaScript", "React", "browser APIs"] },
  { role: "Frontend Developer", experienceLevel: "Advanced", topics: ["JavaScript", "React", "browser APIs"] },
];
await connectDB();
for (const p of profiles) await InterviewProfile.findOneAndUpdate({ role: p.role, experienceLevel: p.experienceLevel }, p, { upsert: true });
console.table((await InterviewProfile.find().lean()).map((p) => ({ id: String(p._id), role: p.role, level: p.experienceLevel, topics: p.topics.join(", ") })));
await mongoose.disconnect();
