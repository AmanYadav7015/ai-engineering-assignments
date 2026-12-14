import mongoose from "mongoose";

const text = (v, max) => typeof v === "string" && v.trim().length > 0 && v.length <= max;
export const isId = (v) => typeof v === "string" && mongoose.isValidObjectId(v);

export function validateRubric(b = {}) {
  if (!text(b.title, 120)) return { error: "title must be 1–120 characters" };
  if (!text(b.assignmentInstructions, 5000)) return { error: "assignmentInstructions must be 1–5000 characters" };
  if (!Array.isArray(b.criteria) || b.criteria.length < 1 || b.criteria.length > 10) return { error: "criteria must be an array of 1–10 items" };
  for (const c of b.criteria) {
    if (!c || !text(c.name, 80) || !text(c.description, 500)) return { error: "each criterion needs a name (≤80) and a description (≤500)" };
  }
  return {
    value: {
      title: b.title.trim(),
      assignmentInstructions: b.assignmentInstructions.trim(),
      criteria: b.criteria.map((c) => ({ name: c.name.trim(), description: c.description.trim() })),
    },
  };
}

export function validateSubmission(b = {}) {
  if (!isId(b.rubricId)) return { error: "A valid rubricId is required" };
  if (!text(b.projectName, 120)) return { error: "projectName must be 1–120 characters" };
  if (!text(b.summary, 5000)) return { error: "summary must be 1–5000 characters" };
  if (b.codeExcerpt !== undefined && (typeof b.codeExcerpt !== "string" || b.codeExcerpt.length > 12000)) {
    return { error: "codeExcerpt must be text of at most 12000 characters" };
  }
  return { value: { rubricId: b.rubricId, projectName: b.projectName.trim(), summary: b.summary.trim(), codeExcerpt: b.codeExcerpt ?? "" } };
}

export function validateApproval(b = {}) {
  if (!text(b.finalFeedback, 20000)) return { error: "finalFeedback must be 1–20000 characters" };
  return { value: { finalFeedback: b.finalFeedback.trim() } };
}
