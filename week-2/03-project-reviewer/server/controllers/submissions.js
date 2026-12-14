import Rubric from "../models/Rubric.js";
import Submission from "../models/Submission.js";
import Review from "../models/Review.js";
import { validateSubmission, isId } from "../validation/inputs.js";
import { draftReview } from "../services/review.service.js";

export async function createSubmission(req, res) {
  const { value, error } = validateSubmission(req.body);
  if (error) return res.status(400).json({ error });
  if (!(await Rubric.exists({ _id: value.rubricId }))) return res.status(404).json({ error: "Rubric not found" });
  res.status(201).json(await Submission.create(value));
}

export async function listSubmissions(req, res) {
  res.json(await Submission.find().populate("rubricId", "title").sort({ createdAt: -1 }).lean());
}

export async function getSubmission(req, res) {
  if (!isId(req.params.id)) return res.status(400).json({ error: "A valid submission id is required" });
  const submission = await Submission.findById(req.params.id).populate("rubricId").lean();
  if (!submission) return res.status(404).json({ error: "Submission not found" });
  res.json(submission);
}

// POST /api/submissions/:id/reviews — create an AI *draft*. Never approves anything.
// Calling it again adds another draft for comparison; approved reviews are untouched (bonus).
export async function generateReview(req, res) {
  if (!isId(req.params.id)) return res.status(400).json({ error: "A valid submission id is required" });
  const submission = await Submission.findById(req.params.id).lean();
  if (!submission) return res.status(404).json({ error: "Submission not found" });
  const rubric = await Rubric.findById(submission.rubricId).lean();
  if (!rubric) return res.status(404).json({ error: "Rubric for this submission not found" });

  const draftFeedback = await draftReview(rubric, submission); // 502 before any write
  const review = await Review.create({ submissionId: submission._id, draftFeedback, status: "draft" });
  res.status(201).json(review);
}

export async function listReviews(req, res) {
  if (!isId(req.params.id)) return res.status(400).json({ error: "A valid submission id is required" });
  if (!(await Submission.exists({ _id: req.params.id }))) return res.status(404).json({ error: "Submission not found" });
  res.json(await Review.find({ submissionId: req.params.id }).sort({ createdAt: -1 }).lean());
}
