// Web search tool for the agent.
//
// We wrap the official TavilySearch tool in our own small tool so that we can:
//   1. log every search to the terminal (proof that research really happened),
//   2. return a compact, predictable JSON shape (title, url, short snippet),
//   3. turn search failures into a clear error message the model must disclose.
import { tool } from "@langchain/core/tools";
import { TavilySearch } from "@langchain/tavily";
import { z } from "zod";
import { config } from "../config/env.js";

export const SEARCH_TOOL_NAME = "search_job_market";

// Created once. These options control *how* we search, not whether results are true.
const tavily = new TavilySearch({
  tavilyApiKey: config.tavilyApiKey,
  maxResults: 5,
  topic: "general",
  searchDepth: "basic",
  timeRange: "year", // prefer recent pages (job postings go stale quickly)
});

const MAX_SNIPPET_LENGTH = 600;

export const searchJobMarketTool = tool(
  async ({ query }) => {
    console.log(`[tool] ${SEARCH_TOOL_NAME} called -> query: "${query}"`);

    try {
      const raw = await tavily.invoke({ query });

      // TavilySearch reports problems as { error: "..." } instead of throwing.
      if (!raw || raw.error || !Array.isArray(raw.results) || raw.results.length === 0) {
        const reason = raw?.error || "no results returned";
        console.log(`[tool] ${SEARCH_TOOL_NAME} failed/empty -> ${reason}`);
        return JSON.stringify({ error: `Search failed or returned no results: ${reason}`, results: [] });
      }

      const results = raw.results.map((r) => ({
        title: r.title,
        url: r.url,
        content: String(r.content ?? "").slice(0, MAX_SNIPPET_LENGTH),
      }));

      console.log(`[tool] ${SEARCH_TOOL_NAME} returned ${results.length} results:`);
      results.forEach((r) => console.log(`         - ${r.url}`));

      return JSON.stringify({ results });
    } catch (error) {
      console.log(`[tool] ${SEARCH_TOOL_NAME} threw an error -> ${error.message}`);
      return JSON.stringify({ error: `Search failed: ${error.message}`, results: [] });
    }
  },
  {
    name: SEARCH_TOOL_NAME,
    description:
      "Search the web for CURRENT job postings, hiring requirements and skill trends for a role and location. " +
      "Returns a JSON object with a list of results (title, url, content). Use short keyword queries, " +
      'e.g. "Backend Developer fresher jobs India Node.js requirements".',
    schema: z.object({
      query: z.string().describe("Concise keyword search query including role, level and location"),
    }),
  }
);
