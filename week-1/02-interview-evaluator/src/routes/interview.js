/**
 * Routes for /interview.
 */
import { Router } from "express";
import { validateEvaluation } from "../validation/validateEvaluation.js";
import { evaluateAnswer, EmptyModelResponseError } from "../services/evaluator.js";

const router = Router();

// POST /interview/evaluate
router.post("/evaluate", async (req, res) => {
  // 1) Validate first - invalid input never reaches the model.
  const { errors, value } = validateEvaluation(req.body);
  if (errors) {
    return res.status(400).json({ error: "Invalid request", details: errors });
  }

  // 2) Call the model and return only the final text.
  try {
    const response = await evaluateAnswer(value);
    return res.status(200).json({ response });
  } catch (error) {
    if (error instanceof EmptyModelResponseError) {
      console.error("Evaluator returned an empty answer");
      return res.status(502).json({ error: "AI service returned an empty answer" });
    }
    // Log details on the server only; keep the client message generic.
    console.error("LangChain call failed:", error.message);
    return res.status(502).json({ error: "AI service failed" });
  }
});

export default router;
