/**
 * Handler for POST /support/reply.
 */
import { validateSupportRequest } from "../validation/validateSupportRequest.js";
import { generateSupportReply } from "../services/supportService.js";

export async function createSupportReply(req, res) {
  // 1. Validate first - invalid requests must never reach the model.
  const errors = validateSupportRequest(req.body);
  if (errors.length > 0) {
    return res.status(400).json({ error: "Invalid request", details: errors });
  }

  const input = {
    customerName: req.body.customerName.trim(),
    complaint: req.body.complaint.trim(),
    tone: req.body.tone.trim().toLowerCase(),
  };

  // 2. Call the model; any upstream failure or empty answer becomes a generic 502.
  try {
    const response = await generateSupportReply(input);
    return res.status(200).json({ response });
  } catch (err) {
    console.error("Gemini call failed:", err.message);
    return res.status(502).json({ error: "Failed to generate a reply from the AI service. Please try again later." });
  }
}
