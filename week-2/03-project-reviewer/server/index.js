import "dotenv/config";
import { connectDB } from "./config/db.js";
import { createApp } from "./app.js";

if (!process.env.GEMINI_API_KEY) console.warn("GEMINI_API_KEY is not set: AI routes will return 502");

try {
  await connectDB();
  const port = process.env.PORT || 8003;
  createApp().listen(port, () => console.log("API listening on", port));
} catch (err) {
  console.error("Database startup failed:", err.message);
  process.exit(1);
}
