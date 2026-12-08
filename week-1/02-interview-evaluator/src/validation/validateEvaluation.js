/**
 * Validate the POST /interview/evaluate body BEFORE any model call.
 * Returns { errors: string[] } on failure or { value } with trimmed fields on success.
 */

const REQUIRED_FIELDS = ["topic", "difficulty", "question", "candidateAnswer"];

// Generous limits to stop accidental huge payloads from reaching the model.
const MAX_LENGTH = { topic: 100, difficulty: 50, question: 1000, candidateAnswer: 5000, referenceAnswer: 5000 };

export function validateEvaluation(body) {
  const errors = [];

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { errors: ["Request body must be a JSON object"] };
  }

  for (const field of REQUIRED_FIELDS) {
    const value = body[field];
    // Whitespace-only strings are treated as empty.
    if (typeof value !== "string" || !value.trim()) {
      errors.push(`${field} is required and must be a non-empty string`);
    } else if (value.trim().length > MAX_LENGTH[field]) {
      errors.push(`${field} must be at most ${MAX_LENGTH[field]} characters`);
    }
  }

  // Bonus: referenceAnswer is optional, but if provided it must be a non-empty string.
  const { referenceAnswer } = body;
  if (referenceAnswer !== undefined && referenceAnswer !== null) {
    if (typeof referenceAnswer !== "string" || !referenceAnswer.trim()) {
      errors.push("referenceAnswer, if provided, must be a non-empty string");
    } else if (referenceAnswer.trim().length > MAX_LENGTH.referenceAnswer) {
      errors.push(`referenceAnswer must be at most ${MAX_LENGTH.referenceAnswer} characters`);
    }
  }

  if (errors.length) return { errors };

  return {
    value: {
      topic: body.topic.trim(),
      difficulty: body.difficulty.trim(),
      question: body.question.trim(),
      candidateAnswer: body.candidateAnswer.trim(),
      referenceAnswer: typeof referenceAnswer === "string" ? referenceAnswer.trim() : undefined,
    },
  };
}
