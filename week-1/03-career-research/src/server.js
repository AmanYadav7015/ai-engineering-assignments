// Entry point: Express app for the AI Career Research Assistant.
import express from "express";
import { config } from "./config/env.js";
import careerRoutes from "./routes/careerRoutes.js";

const app = express();
app.use(express.json({ limit: "20kb" }));

app.get("/health", (req, res) => res.json({ status: "ok" }));
app.use("/career", careerRoutes);

// Unknown routes
app.use((req, res) => res.status(404).json({ error: "Route not found" }));

// Malformed JSON / oversized body -> 400 instead of an HTML stack trace.
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed" || err.type === "entity.too.large") {
    return res.status(400).json({ error: "Request body must be valid JSON (max 20kb)" });
  }
  console.error("[error] Unexpected:", err.message);
  return res.status(500).json({ error: "Internal server error" });
});

app.listen(config.port, () => {
  console.log(`Career Research Assistant running on http://localhost:${config.port}`);
});
