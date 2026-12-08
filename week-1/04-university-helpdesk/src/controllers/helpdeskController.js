import { validateChatBody } from "../utils/validation.js";
import { askHelpdesk } from "../agent/helpdeskAgent.js";

export async function chat(req, res) {
  // 1. Validate BEFORE calling the model.
  const validationError = validateChatBody(req.body);
  if (validationError) {
    return res.status(400).json({ error: validationError });
  }

  const prompt = req.body.prompt.trim();
  console.log(`\n[request] ${prompt}`);

  // 2. Call the agent; any upstream failure becomes a generic 502.
  try {
    const answer = await askHelpdesk(prompt);

    if (!answer) {
      console.error("[error] Agent returned an empty answer");
      return res.status(502).json({ error: "AI service returned an empty response" });
    }

    console.log(`[response] ${answer}`);
    return res.status(200).json({ response: answer });
  } catch (error) {
    console.error("[error] Agent call failed:", error.message);
    return res.status(502).json({ error: "AI service failed" });
  }
}
