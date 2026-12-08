import { z } from "zod";

export const MAX_PROMPT_LENGTH = 2000;

const chatSchema = z.object({
  prompt: z
    .string({ error: "prompt must be a string" })
    .trim()
    .min(1, "prompt must not be empty")
    .max(MAX_PROMPT_LENGTH, `prompt must be at most ${MAX_PROMPT_LENGTH} characters`),
});

// Express middleware: reject bad input with 400 BEFORE the model is ever called.
export function validateChatBody(req, res, next) {
  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
    return res.status(400).json({ error: "Request body must be a JSON object like {\"prompt\": \"...\"}" });
  }

  const parsed = chatSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid request" });
  }

  req.validated = parsed.data; // trimmed prompt
  next();
}
