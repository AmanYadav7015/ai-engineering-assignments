import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import Rubric from "../models/Rubric.js";
import Submission from "../models/Submission.js";
import { rubric, submissions } from "./fixtures.js";

await connectDB();
const r = await Rubric.findOneAndUpdate({ title: rubric.title }, rubric, { upsert: true, new: true });
for (const s of submissions) await Submission.findOneAndUpdate({ projectName: s.projectName }, { ...s, rubricId: r._id }, { upsert: true });
console.table((await Submission.find().lean()).map((s) => ({ id: String(s._id), project: s.projectName, status: s.status })));
await mongoose.disconnect();
