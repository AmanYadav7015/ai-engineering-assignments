// Deterministic checks that run before any database write or model call.
import mongoose from "mongoose";
import { LEVELS } from "../models/InterviewProfile.js";
import { RUBRICS } from "../models/AnswerReview.js";

const text = (v, max) => typeof v === "string" && v.trim().length > 0 && v.length <= max;

export function validateProfile(body = {}) {
  const { role, experienceLevel, topics } = body;
  if (!text(role, 100) || role.trim().length < 2) return { error: "role must be 2–100 characters" };
  if (!LEVELS.includes(experienceLevel)) return { error: `experienceLevel must be one of ${LEVELS.join(", ")}` };
  if (!Array.isArray(topics)) return { error: "topics must be a non-empty array of strings" };
  const clean = [...new Set(topics.map((t) => (typeof t === "string" ? t.trim() : "")))];
  if (!clean.length || clean.length > 10 || clean.some((t) => !t || t.length > 60)) {
    return { error: "topics must contain 1–10 non-empty items of at most 60 characters" };
  }
  return { value: { role: role.trim(), experienceLevel, topics: clean } };
}

export function validateId(id, name = "profileId") {
  return typeof id === "string" && mongoose.isValidObjectId(id) ? null : `A valid ${name} is required`;
}

export function validateGenerate(body = {}) {
  const idError = validateId(body.profileId);
  if (idError) return { error: idError };
  const n = body.questionCount;
  if (!Number.isInteger(n) || n < 1 || n > 10) return { error: "questionCount must be an integer from 1 to 10" };
  return { value: { profileId: body.profileId, questionCount: n } };
}

export function validateReview(body = {}) {
  const idError = validateId(body.profileId);
  if (idError) return { error: idError };
  if (!text(body.question, 1000)) return { error: "question must be 1–1000 characters" };
  if (!text(body.answer, 6000)) return { error: "answer must be 1–6000 characters" };
  const rubric = body.rubric ?? "conceptual";
  if (!RUBRICS.includes(rubric)) return { error: `rubric must be one of ${RUBRICS.join(", ")}` };
  return { value: { profileId: body.profileId, question: body.question.trim(), answer: body.answer.trim(), rubric } };
}
