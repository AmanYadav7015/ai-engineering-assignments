import "dotenv/config";
import { ChatGoogle } from "@langchain/google";

// Fail fast if the key is missing (we never print the key itself).
if (!process.env.GEMINI_API_KEY) {
  throw new Error("Missing GEMINI_API_KEY. Copy .env.example to .env and add your key.");
}

export const modelName = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

export const llm = new ChatGoogle({
  model: modelName,
  apiKey: process.env.GEMINI_API_KEY,
  temperature: 0.2, // low temperature -> more consistent, factual answers
  maxOutputTokens: 1024,
});
