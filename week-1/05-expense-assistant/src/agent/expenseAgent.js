import { createAgent } from "langchain";
import { llm } from "../config/llm.js";
import { expenseTools } from "../tools/expenseTools.js";
import { systemPrompt } from "../prompts/systemPrompt.js";

// One agent with all the expense tools registered.
export const expenseAgent = createAgent({
  model: llm,
  tools: expenseTools,
  systemPrompt,
});

// Pull plain text out of the final AI message. Gemini content can be a string
// or an array of parts ({ type: "text", text }), so handle both.
export function extractFinalText(result) {
  const last = result?.messages?.at(-1);
  if (!last) return "";

  const { content } = last;
  if (typeof content === "string") return content.trim();
  if (Array.isArray(content)) {
    return content
      .filter((part) => typeof part === "string" || part?.type === "text")
      .map((part) => (typeof part === "string" ? part : part.text))
      .join("")
      .trim();
  }
  return "";
}

export async function askExpenseAgent(prompt, { allowExpenseWrites = false } = {}) {
  const result = await expenseAgent.invoke(
    { messages: [{ role: "user", content: prompt }] },
    { configurable: { allowExpenseWrites } },
  );
  return extractFinalText(result);
}
