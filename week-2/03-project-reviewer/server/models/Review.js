import mongoose from "mongoose";
// draftFeedback = what the model wrote (never edited).
// finalFeedback = what the instructor approved and released (may be edited).
const schema = new mongoose.Schema(
  {
    submissionId: { type: mongoose.Schema.Types.ObjectId, ref: "Submission", required: true, index: true },
    draftFeedback: { type: String, required: true, maxlength: 20000 },
    finalFeedback: { type: String, maxlength: 20000 },
    status: { type: String, enum: ["draft", "approved"], default: "draft" },
    approvedAt: { type: Date },
  },
  { timestamps: true },
);
export default mongoose.model("Review", schema);
