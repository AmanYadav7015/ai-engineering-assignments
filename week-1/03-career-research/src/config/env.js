// Loads environment variables and checks required keys at startup.
// We only check that keys exist - we never print their values.
import "dotenv/config";

const required = ["GEMINI_API_KEY", "TAVILY_API_KEY"];
const missing = required.filter((name) => !process.env[name]);

if (missing.length > 0) {
  throw new Error(`Missing required environment variables: ${missing.join(", ")} (see .env.example)`);
}

export const config = {
  geminiApiKey: process.env.GEMINI_API_KEY,
  geminiModel: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
  tavilyApiKey: process.env.TAVILY_API_KEY,
  port: Number(process.env.PORT) || 3003,
  // How long one full agent run (model + searches) may take before we give up.
  agentTimeoutMs: 90_000,
};

console.log("Config loaded: GEMINI_API_KEY and TAVILY_API_KEY are set");
console.log("Using model:", config.geminiModel);
