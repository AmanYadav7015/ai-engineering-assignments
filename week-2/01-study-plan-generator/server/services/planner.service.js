// Builds the planner prompt and asks the model for a plain-text plan.
// It never touches the database: preview and confirm decide about persistence.
import { invokeText } from "./llm.service.js";
import { STUDY_PLANNER_SYSTEM_PROMPT, buildStudyPlannerPrompt } from "../prompts/GoalPrompt.js";

export async function generateStudyPlan(goal, window) {
  return invokeText([
    { role: "system", content: STUDY_PLANNER_SYSTEM_PROMPT },
    { role: "user", content: buildStudyPlannerPrompt(goal, window) },
  ]);
}
