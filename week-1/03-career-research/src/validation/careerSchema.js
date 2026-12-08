// Request body validation with zod. This runs BEFORE we call the model,
// so bad input never costs an API call.
import { z } from "zod";

const requiredText = (field, max) =>
  z
    .string({ error: `${field} is required and must be a string` })
    .trim()
    .min(1, `${field} must not be empty`)
    .max(max, `${field} must be at most ${max} characters`);

export const careerRequestSchema = z.object({
  targetRole: requiredText("targetRole", 100),
  experienceLevel: requiredText("experienceLevel", 50),
  location: requiredText("location", 100),
  // An empty array is allowed - it means the student is a complete beginner.
  currentSkills: z
    .array(
      z
        .string({ error: "every item in currentSkills must be a string" })
        .trim()
        .min(1, "currentSkills must not contain empty strings")
        .max(60, "each skill must be at most 60 characters"),
      { error: "currentSkills is required and must be an array of strings" }
    )
    .max(50, "currentSkills can contain at most 50 skills"),
  // Bonus: optional number of weeks to plan for (defaults to 4 in the prompt).
  weeksAvailable: z
    .number({ error: "weeksAvailable must be a number" })
    .int("weeksAvailable must be a whole number")
    .min(1, "weeksAvailable must be at least 1")
    .max(24, "weeksAvailable must be at most 24")
    .optional(),
});

// Returns { data } on success or { errors: [...] } with readable messages.
export function validateCareerRequest(body) {
  const result = careerRequestSchema.safeParse(body ?? {});
  if (result.success) {
    return { data: result.data };
  }
  const errors = result.error.issues.map((issue) => {
    const path = issue.path.join(".");
    return path ? `${path}: ${issue.message}` : issue.message;
  });
  return { errors };
}
