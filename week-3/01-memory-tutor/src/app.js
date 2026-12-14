import express from "express";
import cors from "cors";
import { makeTutorController } from "./controllers/tutorController.js";

export function createApp(store) {
  const app = express();
  const tutor = makeTutorController(store);
  app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5181" }));
  app.use(express.json({ limit: "50kb" }));
  app.get("/", (req, res) => res.json({ message: "Memory tutor running", memoryMode: store.mode }));
  app.post("/api/tutor/chat", tutor.chat);
  app.delete("/api/tutor/conversations/:id", tutor.clear);
  app.use((req, res) => res.status(404).json({ error: "Route not found" }));
  app.use((err, req, res, next) => {
    if (err.name === "AIServiceError") {
      console.error("AI error:", err.message, err.cause?.message?.slice(0, 120) ?? "");
      return res.status(502).json({ error: "The AI service failed. Please try again." });
    }
    if (err.type === "entity.parse.failed") return res.status(400).json({ error: "Malformed JSON body" });
    if (err.type === "entity.too.large") return res.status(400).json({ error: "Request body too large" });
    console.error("Server error:", err.message);
    res.status(500).json({ error: "Server error" });
  });
  return app;
}
