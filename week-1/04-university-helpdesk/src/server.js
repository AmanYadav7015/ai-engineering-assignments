import "dotenv/config";
import express from "express";
import helpdeskRoutes from "./routes/helpdeskRoutes.js";

const app = express();
app.use(express.json());

app.get("/health", (req, res) => res.json({ status: "ok" }));
app.use("/helpdesk", helpdeskRoutes);

// Unknown routes
app.use((req, res) => res.status(404).json({ error: "Route not found" }));

// Malformed JSON bodies and any other unexpected errors
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Request body must be valid JSON" });
  }
  console.error("[error] Unexpected:", err.message);
  return res.status(500).json({ error: "Internal server error" });
});

const PORT = process.env.PORT || 3004;
app.listen(PORT, () => {
  console.log(`University Helpdesk running on http://localhost:${PORT}`);
});
