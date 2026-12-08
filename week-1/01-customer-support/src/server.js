/**
 * Entry point: Express app for the AI Customer Support Assistant.
 */
import "dotenv/config";
import express from "express";
import supportRoutes from "./routes/supportRoutes.js";
import { model } from "./config/geminiClient.js"; // importing also validates GEMINI_API_KEY

const app = express();
const PORT = process.env.PORT || 3001;

app.use(express.json({ limit: "10kb" }));

app.get("/health", (req, res) => res.json({ status: "ok" }));
app.use("/support", supportRoutes);

// Unknown routes
app.use((req, res) => res.status(404).json({ error: "Route not found" }));

// Malformed JSON (or other body-parser errors) -> 400; anything else -> 500.
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed" || err instanceof SyntaxError) {
    return res.status(400).json({ error: "Invalid request", details: ["Request body must be valid JSON."] });
  }
  if (err.type === "entity.too.large") {
    return res.status(400).json({ error: "Invalid request", details: ["Request body is too large."] });
  }
  console.error("Unexpected error:", err.message);
  res.status(500).json({ error: "Internal server error" });
});

app.listen(PORT, () => {
  console.log(`Customer support API running on http://localhost:${PORT} (model: ${model})`);
});
