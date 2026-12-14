import InterviewProfile from "../models/InterviewProfile.js";
import PracticeSet from "../models/PracticeSet.js";
import AnswerReview from "../models/AnswerReview.js";
import { validateGenerate, validateReview } from "../validation/inputs.js";
import { generateQuestions, reviewAnswer } from "../services/interview.service.js";

// Validate → load the saved profile → call the model → save only a non-empty result.
// AIServiceError (502) is thrown before any write, so failures never create documents.
export async function generatePractice(req, res) {
  const { value, error } = validateGenerate(req.body);
  if (error) return res.status(400).json({ error });
  const profile = await InterviewProfile.findById(value.profileId).lean();
  if (!profile) return res.status(404).json({ error: "Profile not found" });

  const questionsText = await generateQuestions(profile, value.questionCount);
  const set = await PracticeSet.create({ profileId: profile._id, questionCount: value.questionCount, questionsText });
  res.status(201).json(set);
}

export async function reviewPractice(req, res) {
  const { value, error } = validateReview(req.body);
  if (error) return res.status(400).json({ error });
  const profile = await InterviewProfile.findById(value.profileId).lean();
  if (!profile) return res.status(404).json({ error: "Profile not found" });

  const feedback = await reviewAnswer(profile, value);
  const review = await AnswerReview.create({ ...value, profileId: profile._id, feedback });
  res.status(201).json(review);
}
