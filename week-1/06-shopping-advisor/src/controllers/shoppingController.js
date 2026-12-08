import { shoppingAgent } from "../agent/shoppingAgent.js";
import { extractFinalText } from "../utils/extractText.js";

export async function chat(req, res) {
  const { prompt } = req.validated;
  console.log(`\n[request] POST /shopping/chat prompt="${prompt}"`);

  let result;
  try {
    // Each request is independent (no memory); the agent may call several tools before answering.
    result = await shoppingAgent.invoke(
      { messages: [{ role: "user", content: prompt }] },
      { recursionLimit: 25 }
    );
  } catch (error) {
    console.error("[error] Agent call failed:", error.message);
    return res.status(502).json({ error: "AI service failed. Please try again later." });
  }

  const response = extractFinalText(result?.messages);
  if (!response) {
    console.error("[error] Agent returned no final text");
    return res.status(502).json({ error: "AI service returned an empty answer." });
  }

  // Only the final answer text is sent - never raw tool calls or tool results.
  return res.status(200).json({ response });
}
