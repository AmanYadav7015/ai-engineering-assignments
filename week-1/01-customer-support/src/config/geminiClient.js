/**
 * Reusable Gemini SDK client.
 * Created once when the module is first imported, then shared by every request.
 */
import "dotenv/config";
import { GoogleGenAI } from "@google/genai";

// Verify configuration without ever printing the secret itself.
if (!process.env.GEMINI_API_KEY) {
  throw new Error("Missing GEMINI_API_KEY. Copy .env.example to .env and add your key.");
}

export const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { timeout: 15000 }, // fail fast instead of hanging a request forever
});

// Model name comes from the environment so it can change without code edits.
export const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
