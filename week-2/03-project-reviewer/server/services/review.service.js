import { invokeText } from "./llm.service.js";
import { reviewerSystemPrompt, buildSubmissionPrompt } from "../prompts/reviewer.prompt.js";

export function draftReview(rubric, submission) {
  return invokeText([
    { role: "system", content: reviewerSystemPrompt(rubric) },
    { role: "user", content: buildSubmissionPrompt(submission) },
  ]);
}
