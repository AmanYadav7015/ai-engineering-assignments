import InterviewProfile from "../models/InterviewProfile.js";
import AnswerReview from "../models/AnswerReview.js";
import PracticeSet from "../models/PracticeSet.js";
import { validateProfile, validateId } from "../validation/inputs.js";

export async function createProfile(req, res) {
  const { value, error } = validateProfile(req.body);
  if (error) return res.status(400).json({ error });
  res.status(201).json(await InterviewProfile.create(value));
}

export async function listProfiles(req, res) {
  res.json(await InterviewProfile.find().sort({ createdAt: -1 }).lean());
}

async function requireProfile(req, res) {
  const error = validateId(req.params.id, "profile id");
  if (error) return void res.status(400).json({ error });
  if (!(await InterviewProfile.exists({ _id: req.params.id }))) return void res.status(404).json({ error: "Profile not found" });
  return true;
}

export async function listReviews(req, res) {
  if (!(await requireProfile(req, res))) return;
  res.json(await AnswerReview.find({ profileId: req.params.id }).sort({ createdAt: -1 }).lean());
}

export async function listPracticeSets(req, res) {
  if (!(await requireProfile(req, res))) return;
  res.json(await PracticeSet.find({ profileId: req.params.id }).sort({ createdAt: -1 }).lean());
}
