/**
 * Validate the request body BEFORE any paid model call is made.
 * Returns a list of error messages; an empty list means the body is valid.
 */
import { ALLOWED_TONES } from "../prompts/supportPrompt.js";

const MAX_NAME_LENGTH = 100;
const MAX_COMPLAINT_LENGTH = 2000;

export function validateSupportRequest(body) {
  const errors = [];

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return ["Request body must be a JSON object."];
  }

  const { customerName, complaint, tone } = body;

  if (typeof customerName !== "string" || customerName.trim() === "") {
    errors.push("customerName is required and must be a non-empty string.");
  } else if (customerName.trim().length > MAX_NAME_LENGTH) {
    errors.push(`customerName must be at most ${MAX_NAME_LENGTH} characters.`);
  }

  if (typeof complaint !== "string" || complaint.trim() === "") {
    errors.push("complaint is required and must be a non-empty string.");
  } else if (complaint.trim().length > MAX_COMPLAINT_LENGTH) {
    errors.push(`complaint must be at most ${MAX_COMPLAINT_LENGTH} characters.`);
  }

  if (typeof tone !== "string" || !ALLOWED_TONES.includes(tone.trim().toLowerCase())) {
    errors.push(`tone must be one of: ${ALLOWED_TONES.join(", ")}.`);
  }

  return errors;
}
