// Creates the Gemini chat model once and reuses it for every request.
import { ChatGoogle } from "@langchain/google";
import { config } from "./env.js";

export const llm = new ChatGoogle({
  model: config.geminiModel,
  apiKey: config.geminiApiKey,
  temperature: 0.3, // low-ish: we want grounded, consistent answers
  maxOutputTokens: 4096, // the roadmap answer is long, so give it room
});
