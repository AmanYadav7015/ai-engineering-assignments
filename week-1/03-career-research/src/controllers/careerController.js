import { validateCareerRequest } from "../validation/careerSchema.js";
import { analyzeCareer } from "../agent/careerAgent.js";

// POST /career/analyze
export async function analyzeCareerHandler(req, res) {
  // 1. Validate first - never call the model with bad input.
  const { data, errors } = validateCareerRequest(req.body);
  if (errors) {
    return res.status(400).json({ error: "Invalid request body", details: errors });
  }

  console.log(`\n[request] ${data.targetRole} | ${data.experienceLevel} | ${data.location}`);

  // 2. Run the agent; any upstream failure becomes a 502.
  try {
    const response = await analyzeCareer(data);

    if (!response) {
      console.error("[error] Agent returned an empty answer");
      return res.status(502).json({ error: "AI service returned an empty answer" });
    }

    return res.status(200).json({ response });
  } catch (error) {
    console.error("[error] Agent call failed:", error.message);
    return res.status(502).json({ error: "AI service failed. Please try again later." });
  }
}
