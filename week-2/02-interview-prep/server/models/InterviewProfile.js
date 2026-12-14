import mongoose from "mongoose";
export const LEVELS = ["Beginner", "Intermediate", "Advanced"];
const schema = new mongoose.Schema(
  {
    role: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    experienceLevel: { type: String, required: true, enum: LEVELS },
    topics: {
      type: [{ type: String, trim: true, maxlength: 60 }],
      validate: [(v) => v.length > 0 && v.length <= 10 && v.every((t) => t.length > 0), "topics must contain 1–10 non-empty items"],
    },
  },
  { timestamps: true },
);
export default mongoose.model("InterviewProfile", schema);
