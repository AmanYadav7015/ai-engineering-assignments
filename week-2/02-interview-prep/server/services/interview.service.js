// Stateless AI calls: every invocation receives the saved profile (and question) explicitly.
import { invokeText } from "./llm.service.js";
import { INTERVIEWER_SYSTEM_PROMPT, buildQuestionPrompt } from "../prompts/interviewer.prompt.js";
import { evaluatorSystemPrompt, buildReviewPrompt } from "../prompts/evaluator.prompt.js";

export function generateQuestions(profile, questionCount) {
  return invokeText([
    { role: "system", content: INTERVIEWER_SYSTEM_PROMPT },
    { role: "user", content: buildQuestionPrompt(profile, questionCount) },
  ]);
}

export function reviewAnswer(profile, { question, answer, rubric }) {
  return invokeText([
    { role: "system", content: evaluatorSystemPrompt(rubric) },
    { role: "user", content: buildReviewPrompt(profile, question, answer) },
  ]);
}
