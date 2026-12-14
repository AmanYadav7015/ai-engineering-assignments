// Thrown when the model provider fails or returns nothing useful.
// Controllers map it to HTTP 502 so it is never confused with a database error (500).
export class AIServiceError extends Error {
  constructor(message, cause) {
    super(message);
    this.name = "AIServiceError";
    this.cause = cause;
  }
}
