import "dotenv/config";
import { connectDB } from "./config/db.js";
import { createApp } from "./app.js";
import { createMongoStore } from "./memory/mongoStore.js";

if (!process.env.GEMINI_API_KEY) console.warn("GEMINI_API_KEY is not set: chat will return 502");
try {
  await connectDB();
  const port = process.env.PORT || 8103;
  createApp(createMongoStore()).listen(port, () => console.log(`Persistent tutor listening on ${port}`));
} catch (err) {
  console.error("Database startup failed:", err.message);
  process.exit(1);
}
