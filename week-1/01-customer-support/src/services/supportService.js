/**
 * Calls Gemini to generate the support reply.
 */
import { ai, model } from "../config/geminiClient.js";
import { buildSupportPrompt } from "../prompts/supportPrompt.js";

export async function generateSupportReply({ customerName, complaint, tone }) {
  const prompt = buildSupportPrompt({ customerName, complaint, tone });

  // Network call to Gemini - asynchronous, so we await it.
  const result = await ai.models.generateContent({
    model,
    contents: prompt,
    config: { temperature: 0.4 }, // lower temperature = less variation (not a factual guarantee)
  });

  // Extract only the text, never the whole SDK object.
  const text = result?.text?.trim();
  if (!text) {
    throw new Error("Gemini returned an empty answer.");
  }
  return text;
}
