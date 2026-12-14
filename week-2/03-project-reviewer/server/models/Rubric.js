import mongoose from "mongoose";
const criterion = new mongoose.Schema(
  { name: { type: String, required: true, trim: true, maxlength: 80 }, description: { type: String, required: true, trim: true, maxlength: 500 } },
  { _id: false },
);
const schema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    criteria: { type: [criterion], validate: [(v) => v.length >= 1 && v.length <= 10, "1–10 criteria are required"] },
    assignmentInstructions: { type: String, required: true, trim: true, maxlength: 5000 },
  },
  { timestamps: true },
);
export default mongoose.model("Rubric", schema);
