import { invokeText } from "./llm.service.js";
import { TUTOR_SYSTEM_PROMPT } from "../prompts/tutorPrompt.js";
import { traceModelInput } from "../utils/trace.js";

// System prompt first, then this conversation's history in order, then the current prompt exactly once.
export function buildMessages(history, prompt) {
  return [{ role: "system", content: TUTOR_SYSTEM_PROMPT }, ...history, { role: "user", content: prompt }];
}

export async function askTutor(store, conversationId, prompt) {
  const history = await store.getHistory(conversationId);
  const messages = buildMessages(history, prompt);
  traceModelInput(store.mode, conversationId, messages);
  const response = await invokeText(messages); // throws AIServiceError → 502, history untouched
  await store.appendTurn(conversationId, prompt, response); // only after a successful, non-empty answer
  return response;
}
