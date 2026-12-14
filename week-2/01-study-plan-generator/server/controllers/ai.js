import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import StudyGoal from "../models/StudyGoal.js";
import StudyPlan, { MAX_PLAN_TEXT } from "../models/StudyPlan.js";
import { planWindow } from "../utils/planWindow.js";
import { generateStudyPlan } from "../services/planner.service.js";
import { invokeText } from "../services/llm.service.js";
import { STUDY_ASSISTANT_SYSTEM_PROMPT } from "../prompts/ChatSystemPrompt.js";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function badRequest(res, error) {
  return res.status(400).json({ error });
}

// Shared by preview and confirm: validate the ID, load the goal, check the dates.
// Returns { goal, window } or sends the error response and returns null.
async function loadPlannableGoal(goalId, res) {
  if (typeof goalId !== "string" || !mongoose.isValidObjectId(goalId)) {
    badRequest(res, "A valid goalId is required");
    return null;
  }
  const goal = await StudyGoal.findById(goalId); // DB errors → 500 in the error middleware
  if (!goal) {
    res.status(404).json({ error: "Study goal not found" });
    return null;
  }
  const window = planWindow(goal);
  if (window.error) {
    badRequest(res, window.error);
    return null;
  }
  return { goal, window };
}

// POST /api/plans/preview — generate only. Never writes to MongoDB.
export async function previewPlan(req, res) {
  const loaded = await loadPlannableGoal(req.body?.goalId, res);
  if (!loaded) return;
  const { goal, window } = loaded;
  const generatedPlan = await generateStudyPlan(goal, window); // AIServiceError → 502
  res.json({
    goalId: goal.id,
    days: window.days,
    availableHours: window.availableHours,
    goalVersion: goal.updatedAt.toISOString(),
    previewId: randomUUID(),
    generatedPlan,
  });
}

// POST /api/plans/confirm — save the student-approved draft. No model call.
export async function confirmPlan(req, res) {
  const { goalId, goalVersion, generatedPlan, previewId } = req.body ?? {};
  if (typeof goalVersion !== "string" || Number.isNaN(Date.parse(goalVersion))) {
    return badRequest(res, "goalVersion from the preview is required");
  }
  if (typeof generatedPlan !== "string" || !generatedPlan.trim()) {
    return badRequest(res, "generatedPlan must be non-empty text");
  }
  if (generatedPlan.length > MAX_PLAN_TEXT) {
    return badRequest(res, `generatedPlan must be at most ${MAX_PLAN_TEXT} characters`);
  }
  if (previewId !== undefined && (typeof previewId !== "string" || !UUID.test(previewId))) {
    return badRequest(res, "previewId must be the UUID returned by the preview");
  }

  const loaded = await loadPlannableGoal(goalId, res); // re-checks 404 and the dates
  if (!loaded) return;
  const { goal } = loaded;

  if (goal.updatedAt.toISOString() !== new Date(goalVersion).toISOString()) {
    return res.status(409).json({
      error: "The goal changed after this preview. Generate a new preview before saving.",
    });
  }

  try {
    const plan = await StudyPlan.create({
      goalId: goal._id,
      title: `AI Study Plan: ${goal.subject}`.slice(0, 120),
      generatedPlan: generatedPlan.trim(),
      source: "ai",
      previewId,
      tasks: [],
    });
    res.status(201).json(plan);
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ error: "This preview has already been saved" });
    }
    throw err;
  }
}

// POST /api/ai/chat — simple stateless study assistant (Class 3 scope).
export async function chat(req, res) {
  const { prompt } = req.body ?? {};
  if (typeof prompt !== "string" || !prompt.trim() || prompt.length > 4000) {
    return badRequest(res, "A non-empty prompt (max 4000 characters) is required");
  }
  const response = await invokeText([
    { role: "system", content: STUDY_ASSISTANT_SYSTEM_PROMPT },
    { role: "user", content: prompt.trim() },
  ]);
  res.json({ response });
}
