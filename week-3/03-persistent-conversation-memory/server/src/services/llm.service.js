// One reusable LangChain Gemini model for the whole server.
// invokeText() is the only function the rest of the app calls: it returns trimmed
// plain text or throws AIServiceError (provider failure or empty answer).
import { ChatGoogle } from "@langchain/google";
import { AIServiceError } from "../errors/AIServiceError.js";

let model = null;

function getModel() {
  if (model) return model;
  if (!process.env.GEMINI_API_KEY) {
    throw new AIServiceError("GEMINI_API_KEY is not configured on the server");
  }
  model = new ChatGoogle({
    model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
    apiKey: process.env.GEMINI_API_KEY,
    temperature: 0.3,
    maxOutputTokens: 1500,
  });
  return model;
}

// Tests swap in a fake model so they never call Gemini.
export function setModelForTests(fakeModel) {
  model = fakeModel;
}

export async function invokeText(messages) {
  let result;
  try {
    result = await getModel().invoke(messages);
  } catch (err) {
    if (err instanceof AIServiceError) throw err;
    throw new AIServiceError("The AI provider request failed", err);
  }
  const text = typeof result?.text === "string" ? result.text.trim() : "";
  if (!text) throw new AIServiceError("The AI returned an empty response");
  return text;
}
