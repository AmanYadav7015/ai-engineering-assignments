import "dotenv/config";
import { ChatGoogle } from "@langchain/google";

// Fail fast if the key is missing (never print the key itself).
if (!process.env.GEMINI_API_KEY) {
  throw new Error("Missing GEMINI_API_KEY in .env (see .env.example)");
}

export const modelName = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

// Low temperature: a helpdesk should be factual, not creative.
export const llm = new ChatGoogle({
  model: modelName,
  apiKey: process.env.GEMINI_API_KEY,
  temperature: 0.1,
  maxOutputTokens: 1024,
});

console.log(`Gemini model configured: ${modelName}`);
