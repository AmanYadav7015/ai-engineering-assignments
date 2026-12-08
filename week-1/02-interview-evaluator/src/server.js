/**
 * Entry point: Express app for the AI Interview Feedback System.
 * Client -> Express -> validation -> LangChain (llm.invoke) -> Gemini -> JSON
 */
import "dotenv/config";
import express from "express";
import interviewRouter from "./routes/interview.js";

const app = express();

// Parse JSON request bodies (small limit is plenty for interview answers).
app.use(express.json({ limit: "50kb" }));

// Simple health check.
app.get("/health", (req, res) => res.json({ status: "ok" }));

app.use("/interview", interviewRouter);

// Unknown routes.
app.use((req, res) => res.status(404).json({ error: "Route not found" }));

// Malformed JSON / oversized body -> 400 instead of an HTML error page.
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Request body must be valid JSON" });
  }
  if (err.type === "entity.too.large") {
    return res.status(413).json({ error: "Request body is too large" });
  }
  console.error("Unexpected error:", err.message);
  return res.status(500).json({ error: "Internal server error" });
});

const PORT = process.env.PORT || 3002;
app.listen(PORT, () => {
  console.log(`Interview evaluator running on http://localhost:${PORT}`);
});
