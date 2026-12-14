import Review from "../models/Review.js";
import Submission from "../models/Submission.js";
import { validateApproval, isId } from "../validation/inputs.js";

// PATCH /api/reviews/:id/approve — the only way feedback becomes "approved".
// The status check and the update are one atomic query, so two clicks cannot both approve.
export async function approveReview(req, res) {
  if (!isId(req.params.id)) return res.status(400).json({ error: "A valid review id is required" });
  const { value, error } = validateApproval(req.body);
  if (error) return res.status(400).json({ error });

  const review = await Review.findOneAndUpdate(
    { _id: req.params.id, status: "draft" },
    { $set: { status: "approved", finalFeedback: value.finalFeedback, approvedAt: new Date() } },
    { new: true, runValidators: true },
  );
  if (!review) {
    const exists = await Review.exists({ _id: req.params.id });
    return exists
      ? res.status(409).json({ error: "This review is already approved" })
      : res.status(404).json({ error: "Review not found" });
  }
  await Submission.updateOne({ _id: review.submissionId }, { $set: { status: "reviewed" } });
  res.json(review);
}
