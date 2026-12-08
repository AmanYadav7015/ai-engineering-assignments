import { validateChatBody } from "../validation/chatValidation.js";
import { askExpenseAgent } from "../agent/expenseAgent.js";

export async function chatWithExpenseAssistant(req, res) {
  // 1. Validate before calling the model.
  const error = validateChatBody(req.body);
  if (error) {
    return res.status(400).json({ error });
  }

  const prompt = req.body.prompt.trim();
  console.log(`\n[chat] prompt: ${prompt}`);

  try {
    // 2. Run the agent. Write access is only granted when the client explicitly confirms.
    const response = await askExpenseAgent(prompt, {
      allowExpenseWrites: req.body.confirmAddExpense === true,
    });

    // 3. Treat an empty answer as an upstream failure.
    if (!response) {
      return res.status(502).json({ error: "The AI service returned an empty answer." });
    }

    // Only the final natural-language text goes back to the client.
    return res.status(200).json({ response });
  } catch (err) {
    console.error("[chat] agent call failed:", err.message);
    return res.status(502).json({ error: "The AI service failed to respond. Please try again." });
  }
}
