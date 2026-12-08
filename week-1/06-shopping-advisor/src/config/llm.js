import { ChatGoogle } from "@langchain/google";
import { config } from "./env.js";

// Gemini chat model used by the agent. Low temperature keeps answers factual.
export const llm = new ChatGoogle({
  model: config.geminiModel,
  apiKey: config.geminiApiKey,
  temperature: 0.2,
  maxOutputTokens: 1024,
});
