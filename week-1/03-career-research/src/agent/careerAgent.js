// The search-enabled career research agent (created once at startup).
import { createAgent } from "langchain";
import { llm } from "../config/llm.js";
import { config } from "../config/env.js";
import { searchJobMarketTool } from "../tools/searchTool.js";
import { SYSTEM_PROMPT, buildUserMessage } from "../prompts/careerPrompt.js";
import { buildFinalResponse } from "../utils/agentOutput.js";

const agent = createAgent({
  model: llm,
  tools: [searchJobMarketTool],
  systemPrompt: SYSTEM_PROMPT,
});

// Runs the agent for one student profile and returns the final answer text
// ("" if the model produced nothing usable). Throws on upstream errors.
export async function analyzeCareer(profile) {
  const result = await agent.invoke(
    { messages: [{ role: "user", content: buildUserMessage(profile) }] },
    {
      recursionLimit: 15, // safety stop for runaway tool loops
      signal: AbortSignal.timeout(config.agentTimeoutMs),
    }
  );

  // Development aid: show the message sequence (user -> tool call -> tool result -> answer).
  console.log("[agent] message sequence:", result.messages.map((m) => m.type ?? m._getType?.()).join(" -> "));

  return buildFinalResponse(result.messages);
}
