import express from "express";
import { config } from "./config/env.js";
import shoppingRoutes from "./routes/shoppingRoutes.js";

const app = express();
app.use(express.json({ limit: "10kb" }));

app.get("/health", (req, res) => res.json({ status: "ok" }));
app.use("/shopping", shoppingRoutes);

// Unknown routes
app.use((req, res) => res.status(404).json({ error: "Not found" }));

// Malformed JSON or other body-parsing errors -> 400; anything else -> 500
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed" || err.type === "entity.too.large") {
    return res.status(400).json({ error: "Invalid JSON body" });
  }
  console.error("[error] Unexpected:", err.message);
  return res.status(500).json({ error: "Internal server error" });
});

app.listen(config.port, () => {
  console.log(`Shopping advisor running on http://localhost:${config.port} (model: ${config.geminiModel})`);
});
