import "dotenv/config";

// Fail fast with a clear message if a required key is missing.
for (const key of ["GEMINI_API_KEY", "TAVILY_API_KEY"]) {
  if (!process.env[key]) {
    throw new Error(`Missing ${key}. Copy .env.example to .env and set it.`);
  }
}

export const config = {
  geminiApiKey: process.env.GEMINI_API_KEY,
  geminiModel: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
  port: Number(process.env.PORT) || 3006,
};
