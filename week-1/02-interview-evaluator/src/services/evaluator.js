/**
 * Evaluation service: builds the messages, calls llm.invoke() and
 * extracts plain text from the returned AIMessage.
 */
import { SystemMessage, HumanMessage } from "@langchain/core/messages";
import { llm } from "../config/llm.js";
import { SYSTEM_PROMPT, buildEvaluationInput } from "../prompts/evaluatorPrompt.js";

// Thrown when the model replies but gives us no usable text.
export class EmptyModelResponseError extends Error {}

/**
 * An AIMessage is an object, not a string. Its content may be a string
 * or an array of content blocks, so we pull out only the text parts.
 */
function extractText(aiMessage) {
  if (typeof aiMessage?.text === "string" && aiMessage.text.trim()) {
    return aiMessage.text.trim();
  }
  const { content } = aiMessage ?? {};
  if (typeof content === "string") return content.trim();
  if (Array.isArray(content)) {
    return content
      .filter((block) => block?.type === "text" && typeof block.text === "string")
      .map((block) => block.text)
      .join("")
      .trim();
  }
  return "";
}

export async function evaluateAnswer(input) {
  const messages = [new SystemMessage(SYSTEM_PROMPT), new HumanMessage(buildEvaluationInput(input))];

  const aiMessage = await llm.invoke(messages);
  const text = extractText(aiMessage);

  if (!text) {
    throw new EmptyModelResponseError("Model returned an empty answer");
  }
  return text;
}
