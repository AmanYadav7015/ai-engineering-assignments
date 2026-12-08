/**
 * Reusable LangChain Gemini chat model.
 * Created ONCE when the module is first imported and shared by every request.
 */
import "dotenv/config";
import { ChatGoogle } from "@langchain/google";

// Fail fast if the key is missing (never log the key itself).
if (!process.env.GEMINI_API_KEY) {
  throw new Error("Missing GEMINI_API_KEY. Copy .env.example to .env and add your key.");
}

// Model name comes from the environment so it can change without code edits.
export const modelName = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

export const llm = new ChatGoogle({
  model: modelName,
  apiKey: process.env.GEMINI_API_KEY,
  // Low temperature reduces (but does not remove) variation between gradings.
  temperature: 0.2,
  maxOutputTokens: 1024,
  // Keep retries low so upstream failures surface quickly as a 502.
  maxRetries: 1,
});

console.log(`LangChain Gemini model initialized (${modelName})`);
