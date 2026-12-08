import { createAgent } from "langchain";
import { llm } from "../config/llm.js";
import { universityInfoTool } from "../tools/universityInfoTool.js";
import { systemPrompt } from "../prompts/systemPrompt.js";
import { extractFinalText } from "../utils/extractFinalText.js";

// Agent with one custom tool; the model decides when (and how often) to call it.
const agent = createAgent({
  model: llm,
  tools: [universityInfoTool],
  systemPrompt,
});

/**
 * Runs the agent and returns only the final answer text.
 * Intermediate tool calls are logged to the terminal, never returned.
 */
export async function askHelpdesk(prompt) {
  const result = await agent.invoke({
    messages: [{ role: "user", content: prompt }],
  });

  // Terminal-only trace of which tools the model requested.
  for (const message of result.messages) {
    for (const call of message.tool_calls ?? []) {
      console.log(`[agent] requested tool ${call.name} with`, call.args);
    }
  }

  return extractFinalText(result.messages.at(-1));
}
