import mongoose from "mongoose";
export const MAX_PLAN_TEXT = 50000;
const taskSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 500 },
  completed: { type: Boolean, default: false },
});
const schema = new mongoose.Schema(
  {
    goalId: { type: mongoose.Schema.Types.ObjectId, ref: "StudyGoal", required: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    generatedPlan: { type: String, default: "", maxlength: MAX_PLAN_TEXT },
    source: { type: String, enum: ["manual", "ai"], default: "manual" },
    // Bonus: the preview a plan was confirmed from. Unique, so the same preview
    // cannot be saved twice (double click, retry, second tab).
    previewId: { type: String },
    tasks: [taskSchema],
  },
  { timestamps: true },
);
schema.index({ previewId: 1 }, { unique: true, partialFilterExpression: { previewId: { $type: "string" } } });
export default mongoose.model("StudyPlan", schema);
