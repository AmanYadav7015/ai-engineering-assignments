import "dotenv/config";
import { createApp } from "./app.js";
import { createStore } from "./memory/index.js";

const store = createStore(process.env.MEMORY_MODE || "map");
const port = process.env.PORT || 8101;
if (!process.env.GEMINI_API_KEY) console.warn("GEMINI_API_KEY is not set: chat will return 502");
createApp(store).listen(port, () => console.log(`Tutor listening on ${port} (MEMORY_MODE=${store.mode})`));
