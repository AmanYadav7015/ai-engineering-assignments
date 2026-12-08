import "dotenv/config";
import express from "express";
import expenseRoutes from "./routes/expenseRoutes.js";
import { modelName } from "./config/llm.js";

const app = express();
app.use(express.json());

app.get("/health", (req, res) => res.json({ status: "ok" }));
app.use("/expenses", expenseRoutes);

// Unknown routes
app.use((req, res) => res.status(404).json({ error: "Route not found." }));

// Malformed JSON (and any other unexpected error) handler
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Request body must be valid JSON." });
  }
  console.error("[server] unexpected error:", err.message);
  return res.status(500).json({ error: "Internal server error." });
});

const PORT = process.env.PORT || 3005;
app.listen(PORT, () => {
  console.log(`Expense assistant running on http://localhost:${PORT} (model: ${modelName})`);
});
