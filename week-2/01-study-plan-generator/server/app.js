import express from "express";
import cors from "cors";
import goals from "./routes/goals.js";
import plans from "./routes/plans.js";
import ai from "./routes/ai.js";

export function createApp() {
  const app = express();
  app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5173" }));
  app.use(express.json({ limit: "200kb" }));
  app.get("/", (req, res) => res.json({ message: "StudyPilot API is running" }));
  app.use("/api/goals", goals);
  app.use("/api/plans", plans);
  app.use("/api/ai", ai);
  app.use((req, res) => res.status(404).json({ error: "Route not found" }));
  // Express 5 forwards rejected async handlers here.
  app.use((err, req, res, next) => {
    if (err.name === "AIServiceError") {
      console.error("AI error:", err.message, err.cause?.message ?? "");
      return res.status(502).json({ error: err.message });
    }
    if (err.type === "entity.parse.failed") return res.status(400).json({ error: "Malformed JSON body" });
    if (err.type === "entity.too.large") return res.status(400).json({ error: "Request body too large" });
    if (err.name === "ValidationError" || err.name === "CastError") {
      return res.status(400).json({ error: err.message });
    }
    console.error("Server error:", err.name, err.message);
    res.status(500).json({ error: "Database or server error" });
  });
  return app;
}
